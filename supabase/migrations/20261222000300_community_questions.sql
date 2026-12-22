-- Questions: "answer first, then meet your people".
-- A question is always attached to a post, which is where people talk about it.
--   daily: the team schedules one a day (the post goes up at 6am NZ time on the day)
--   poll:  any member can add one to their own post in a space
-- Results only show once you've answered, and every count is a real count.

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.posts (id) on delete cascade,
  kind text not null check (kind in ('daily', 'poll')),
  options text[] not null check (array_length(options, 1) between 2 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.question_answers (
  question_id uuid not null references public.questions (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  choice smallint not null check (choice >= 0 and choice < 5),
  answered_at timestamptz not null default now(),
  primary key (question_id, user_id)
);
create index if not exists question_answers_user_idx on public.question_answers (user_id, answered_at desc);
create index if not exists question_answers_choice_idx on public.question_answers (question_id, choice);

create table if not exists public.question_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.community_members (user_id) on delete cascade,
  space_id uuid references public.spaces (id) on delete set null,
  question text not null check (char_length(question) between 8 and 160),
  options text[] not null check (array_length(options, 1) between 2 and 5),
  status text not null default 'new' check (status in ('new', 'scheduled', 'declined')),
  created_at timestamptz not null default now()
);
create index if not exists question_suggestions_status_idx on public.question_suggestions (status, created_at desc);
create index if not exists question_suggestions_user_idx on public.question_suggestions (user_id, created_at desc);

alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.question_suggestions enable row level security;

-- Anyone who can see the post can see the question and its options.
drop policy if exists "Members read questions" on public.questions;
create policy "Members read questions" on public.questions
  for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
-- Members only ever read their own answers directly. Totals come from question_results().
drop policy if exists "Members read their own answers" on public.question_answers;
create policy "Members read their own answers" on public.question_answers
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Members and team read suggestions" on public.question_suggestions;
create policy "Members and team read suggestions" on public.question_suggestions
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_team()));

revoke all on public.questions, public.question_answers, public.question_suggestions from anon;
grant select on public.questions, public.question_answers, public.question_suggestions to authenticated;

-- Scheduled posts stay hidden from members until their time comes.
drop policy if exists "Members read posts" on public.posts;
create policy "Members read posts" on public.posts
  for select to authenticated using (
    (select public.can_use_community())
    and (
      (select public.is_team())
      or author_id = (select auth.uid())
      or (status in ('visible', 'deleted', 'removed') and created_at <= now() and not public.is_blocked_with(author_id))
    )
  );

-- ---------------------------------------------------------------------------
-- Answering and results
-- ---------------------------------------------------------------------------

create or replace function public.answer_question(p_question uuid, p_choice int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  q record;
begin
  select qq.options, p.status, p.created_at, p.author_id into q
    from public.questions qq join public.posts p on p.id = qq.post_id where qq.id = p_question;
  if q is null or q.status <> 'visible' or q.created_at > now() or public.is_blocked_with(q.author_id) then
    raise exception 'This question isn''t open';
  end if;
  if p_choice < 0 or p_choice >= array_length(q.options, 1) then raise exception 'Please pick one of the answers'; end if;
  insert into public.question_answers (question_id, user_id, choice) values (p_question, me, p_choice)
  on conflict (question_id, user_id) do update set choice = excluded.choice, answered_at = now();
end;
$$;
revoke execute on function public.answer_question(uuid, int) from public, anon;
grant execute on function public.answer_question(uuid, int) to authenticated;

-- Counts for each answer. Only once you've answered (or if you asked it, or you're the team).
create or replace function public.question_results(p_question uuid)
returns table (choice int, label text, people bigint, mine boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  q record;
  my_choice int;
begin
  select qq.id, qq.options, p.author_id into q
    from public.questions qq join public.posts p on p.id = qq.post_id where qq.id = p_question;
  if q is null or not public.can_use_community() then raise exception 'This question isn''t here'; end if;
  select a.choice into my_choice from public.question_answers a where a.question_id = p_question and a.user_id = me;
  if my_choice is null and q.author_id <> me and not public.is_team() then
    raise exception 'Answer first to see how everyone answered';
  end if;
  return query
    select (o.i - 1)::int, o.label, (select count(*) from public.question_answers a where a.question_id = p_question and a.choice = o.i - 1), coalesce(o.i - 1 = my_choice, false)
      from unnest(q.options) with ordinality as o(label, i)
     order by o.i;
end;
$$;
revoke execute on function public.question_results(uuid) from public, anon;
grant execute on function public.question_results(uuid) to authenticated;

-- People who answered like you, or the opposite. Sorted by how often your answers match
-- across recent questions. Needs your own answer first. Never shows blocked or paused members.
create or replace function public.people_for_question(p_question uuid, p_same boolean)
returns table (handle text, avatar_answers jsonb, flair text[], chat_requests text, their_answer text, matched int, compared int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  my_choice int;
begin
  if not public.can_use_community() then raise exception 'Please join first'; end if;
  select a.choice into my_choice from public.question_answers a where a.question_id = p_question and a.user_id = me;
  if my_choice is null then raise exception 'Answer first to meet people'; end if;
  return query
    with mine as (
      select a.question_id, a.choice from public.question_answers a where a.user_id = me order by a.answered_at desc limit 50
    ), others as (
      select a.user_id, a.choice from public.question_answers a
       where a.question_id = p_question and a.user_id <> me
         and ((p_same and a.choice = my_choice) or (not p_same and a.choice <> my_choice))
       limit 2000
    )
    select m.handle, m.avatar_answers, m.flair, m.chat_requests,
           (select qq.options[o.choice + 1] from public.questions qq where qq.id = p_question),
           (select count(*)::int from public.question_answers b join mine on mine.question_id = b.question_id where b.user_id = o.user_id and b.choice = mine.choice),
           (select count(*)::int from public.question_answers b join mine on mine.question_id = b.question_id where b.user_id = o.user_id)
      from others o
      join public.community_members m on m.user_id = o.user_id and m.status = 'active'
     where not public.is_blocked_with(o.user_id)
     order by 6 desc, 7 desc
     limit 30;
end;
$$;
revoke execute on function public.people_for_question(uuid, boolean) from public, anon;
grant execute on function public.people_for_question(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Making questions
-- ---------------------------------------------------------------------------

create or replace function public.clean_options(p_options text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(left(trim(o), 80) order by i), '{}')
    from unnest(p_options) with ordinality as t(o, i)
   where trim(coalesce(o, '')) <> '';
$$;

-- A member adds a poll to their own post, just after posting it.
create or replace function public.add_poll(p_post uuid, p_options text[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  opts text[] := public.clean_options(p_options);
  new_id uuid;
begin
  if coalesce(array_length(opts, 1), 0) not between 2 and 5 then raise exception 'A poll needs 2 to 5 answers'; end if;
  if not exists (select 1 from public.posts where id = p_post and author_id = me and created_at > now() - interval '15 minutes') then
    raise exception 'You can only add a poll to a post you''ve just written';
  end if;
  insert into public.questions (post_id, kind, options) values (p_post, 'poll', opts) returning id into new_id;
  return new_id;
end;
$$;
revoke execute on function public.add_poll(uuid, text[]) from public, anon;
grant execute on function public.add_poll(uuid, text[]) to authenticated;

-- The team schedules a daily question. It goes up at 6am New Zealand time on the day.
create or replace function public.schedule_daily_question(p_space uuid, p_question text, p_options text[], p_day date, p_suggestion uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  opts text[] := public.clean_options(p_options);
  at_time timestamptz := (p_day::timestamp + time '06:00') at time zone 'Pacific/Auckland';
  post_id uuid;
begin
  if not public.is_team() then raise exception 'Only the team can schedule daily questions'; end if;
  if char_length(trim(coalesce(p_question, ''))) not between 8 and 160 then raise exception 'Please write a question of 8 to 160 characters'; end if;
  if coalesce(array_length(opts, 1), 0) not between 2 and 5 then raise exception 'A question needs 2 to 5 answers'; end if;
  if exists (select 1 from public.questions q join public.posts p on p.id = q.post_id
              where q.kind = 'daily' and p.status <> 'deleted' and (p.created_at at time zone 'Pacific/Auckland')::date = p_day) then
    raise exception 'There''s already a question for that day';
  end if;
  insert into public.posts (space_id, author_id, title, body, wish, tag, created_at, last_activity_at)
  values (p_space, me, trim(p_question), '', 'anything', 'question', greatest(at_time, now()), greatest(at_time, now()))
  returning id into post_id;
  insert into public.questions (post_id, kind, options) values (post_id, 'daily', opts);
  if p_suggestion is not null then
    update public.question_suggestions set status = 'scheduled' where id = p_suggestion;
  end if;
  insert into public.mod_actions (actor_id, action, post_id, space_id, note) values (me, 'schedule daily question', post_id, p_space, p_day::text);
  return post_id;
end;
$$;
revoke execute on function public.schedule_daily_question(uuid, text, text[], date, uuid) from public, anon;
grant execute on function public.schedule_daily_question(uuid, text, text[], date, uuid) to authenticated;

-- Members suggest questions. Three a day.
create or replace function public.suggest_question(p_space uuid, p_question text, p_options text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  opts text[] := public.clean_options(p_options);
  verdict record;
begin
  if (select count(*) from public.question_suggestions where user_id = me and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Thanks! You''ve suggested three today. Try again tomorrow';
  end if;
  if char_length(trim(coalesce(p_question, ''))) not between 8 and 160 then raise exception 'Please write a question of 8 to 160 characters'; end if;
  if coalesce(array_length(opts, 1), 0) not between 2 and 5 then raise exception 'Please give 2 to 5 answers'; end if;
  select * into verdict from public.check_words(p_question || ' ' || array_to_string(opts, ' '));
  if verdict.action = 'hold' then raise exception 'Please reword that so it''s kind to everyone'; end if;
  insert into public.question_suggestions (user_id, space_id, question, options) values (me, p_space, trim(p_question), opts);
end;
$$;
revoke execute on function public.suggest_question(uuid, text, text[]) from public, anon;
grant execute on function public.suggest_question(uuid, text, text[]) to authenticated;

create or replace function public.mod_decline_suggestion(p_suggestion uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.question_suggestions set status = 'declined' where id = p_suggestion;
end;
$$;
revoke execute on function public.mod_decline_suggestion(uuid) from public, anon;
grant execute on function public.mod_decline_suggestion(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Views
-- ---------------------------------------------------------------------------

-- Questions as members see them: total answers, and your own answer if you gave one.
create or replace view public.question_feed with (security_invoker = true) as
  select q.id, q.post_id, q.kind, q.options, p.title as question, p.space_id, s.slug as space_slug, s.name as space_name,
         p.created_at, p.status,
         (select count(*) from public.question_answers a where a.question_id = q.id) as answer_count,
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible') as reply_count,
         (select a.choice from public.question_answers a where a.question_id = q.id and a.user_id = (select auth.uid())) as my_choice
    from public.questions q
    join public.posts p on p.id = q.post_id
    join public.spaces s on s.id = p.space_id;
revoke all on public.question_feed from anon;
grant select on public.question_feed to authenticated;

-- What someone answered on a question post. Shown beside their replies there, which they
-- chose to write in public; members can't read the answers table directly.
create or replace function public.answer_on_post(p_post uuid, p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select q.options[a.choice + 1]
    from public.questions q
    join public.question_answers a on a.question_id = q.id and a.user_id = p_user
   where q.post_id = p_post and public.can_use_community();
$$;
revoke execute on function public.answer_on_post(uuid, uuid) from public, anon;
grant execute on function public.answer_on_post(uuid, uuid) to authenticated;

-- Replies show what the replier answered, when the post is a question.
create or replace view public.reply_feed with (security_invoker = true) as
  select c.id, c.post_id, c.parent_id, c.depth, c.author_id, m.handle as author, m.avatar_answers as author_print,
         case when c.status = 'visible' or c.author_id = (select auth.uid()) or public.is_team() then c.body else '' end as body,
         c.status, c.helped, c.created_at, c.edited_at,
         (select count(*) from public.reactions r where r.comment_id = c.id and r.kind = 'same') as same_count,
         exists (select 1 from public.reactions r where r.comment_id = c.id and r.kind = 'same' and r.user_id = (select auth.uid())) as i_said_same,
         public.answer_on_post(c.post_id, c.author_id) as author_answer
    from public.comments c
    join public.community_members m on m.user_id = c.author_id;
grant select on public.reply_feed to authenticated;

-- ---------------------------------------------------------------------------
-- Start with three broad spaces about the odd things humans do. The earlier
-- starter spaces are hidden (not deleted) if nobody has posted in them yet;
-- the team can show any of them again from the team page.
-- ---------------------------------------------------------------------------
insert into public.spaces (slug, name, about, rule, about_a_label, hosted_by_team) values
  ('everyday-habits', 'Everyday habits', 'The little routines and rituals you thought only you had.', 'Share yours, and be kind about everyone else''s.', false, true),
  ('social-quirks', 'Social quirks', 'Small talk, phone calls, goodbyes and the other odd bits of being around people.', 'Laugh with people, never at them.', false, true),
  ('how-your-mind-works', 'How your mind works', 'Inner voices, daydreams, memory, focus and how your head handles the day.', 'Describe your own mind. No diagnosing other people.', false, true)
on conflict (slug) do nothing;

update public.spaces s set status = 'hidden'
where s.hosted_by_team
  and s.slug not in ('everyday-habits', 'social-quirks', 'how-your-mind-works')
  and not exists (select 1 from public.posts p where p.space_id = s.id);
