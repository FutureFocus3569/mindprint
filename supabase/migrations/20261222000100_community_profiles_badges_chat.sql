-- The Overlap, part 2: profiles and flair, badges, "This helped", post tags, pins,
-- saved posts, search, notifications, and chat requests (accepted before any messages).

-- ---------------------------------------------------------------------------
-- Profiles and flair
-- ---------------------------------------------------------------------------

alter table public.community_settings add column if not exists founding_open boolean not null default true;

alter table public.community_members
  add column if not exists bio text not null default '' check (char_length(bio) <= 200),
  add column if not exists flair text[] not null default '{}' check (cardinality(flair) <= 3),
  add column if not exists avatar_answers jsonb check (avatar_answers is null or pg_column_size(avatar_answers) < 4000),
  add column if not exists chat_requests text not null default 'members' check (chat_requests in ('members', 'nobody'));

-- ---------------------------------------------------------------------------
-- Posts: tags, pins, search. Replies: "This helped".
-- ---------------------------------------------------------------------------

alter table public.posts
  add column if not exists tag text check (tag in ('question', 'win', 'vent', 'tip', 'funny', 'story')),
  add column if not exists pinned boolean not null default false,
  add column if not exists search tsvector generated always as (to_tsvector('english', title || ' ' || body)) stored;
create index if not exists posts_search_idx on public.posts using gin (search);

alter table public.comments add column if not exists helped boolean not null default false;

create table if not exists public.saved_posts (
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- ---------------------------------------------------------------------------
-- Badges. Earned for giving, never for popularity.
-- ---------------------------------------------------------------------------

create table if not exists public.member_badges (
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  badge text not null check (badge in ('founding', 'first-post', 'space-starter', 'good-listener', 'helped-someone', 'helper', 'one-year', 'kindness', 'host')),
  awarded_at timestamptz not null default now(),
  awarded_by uuid references auth.users (id) on delete set null,
  primary key (user_id, badge)
);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  kind text not null check (kind in ('reply', 'helped', 'badge', 'chat-request', 'chat-accepted', 'chat-message')),
  actor_id uuid references public.community_members (user_id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  chat_id uuid,
  badge text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Chat requests and chats. Nothing but the request reaches someone until they accept.
-- ---------------------------------------------------------------------------

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.community_members (user_id) on delete cascade,
  recipient_id uuid not null references public.community_members (user_id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'active', 'declined', 'closed')),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);
create unique index if not exists chats_pair_idx on public.chats (least(requester_id, recipient_id), greatest(requester_id, recipient_id));

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  sender_id uuid not null references public.community_members (user_id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  status text not null default 'visible' check (status in ('visible', 'held', 'removed')),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_chat_idx on public.chat_messages (chat_id, created_at);

create table if not exists public.chat_reads (
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

alter table public.notifications
  add constraint notifications_chat_fk foreign key (chat_id) references public.chats (id) on delete cascade;

alter table public.community_reports add column if not exists chat_message_id uuid references public.chat_messages (id) on delete cascade;
alter table public.community_reports drop constraint if exists community_reports_check;
alter table public.community_reports add constraint community_reports_one_target
  check (num_nonnulls(post_id, comment_id, chat_message_id) = 1);

-- ---------------------------------------------------------------------------
-- Reading rules
-- ---------------------------------------------------------------------------

alter table public.saved_posts enable row level security;
alter table public.member_badges enable row level security;
alter table public.notifications enable row level security;
alter table public.chats enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_reads enable row level security;

revoke all on public.saved_posts, public.member_badges, public.notifications, public.chats, public.chat_messages, public.chat_reads from anon;
revoke insert, update, delete on public.saved_posts, public.member_badges, public.notifications, public.chats, public.chat_messages, public.chat_reads from authenticated;
grant select on public.saved_posts, public.member_badges, public.notifications, public.chats, public.chat_messages, public.chat_reads to authenticated;

create policy "Members see their saved posts" on public.saved_posts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Members see badges" on public.member_badges
  for select to authenticated using ((select public.can_use_community()));
create policy "Members see their notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "People in a chat see it" on public.chats
  for select to authenticated using ((select auth.uid()) in (requester_id, recipient_id));
create policy "People in a chat read it" on public.chat_messages
  for select to authenticated using (
    exists (
      select 1 from public.chats c
       where c.id = chat_id and (select auth.uid()) in (c.requester_id, c.recipient_id)
         and (c.status = 'active' or sender_id = (select auth.uid()) or c.status = 'requested')
    )
    and (status = 'visible' or sender_id = (select auth.uid()))
  );
-- The team never reads private chats, only a message someone reported to them.
create policy "Team reads reported chat messages" on public.chat_messages
  for select to authenticated using (
    (select public.is_team()) and exists (select 1 from public.community_reports r where r.chat_message_id = chat_messages.id)
  );
create policy "Members see their own read markers" on public.chat_reads
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Feeds, with the new columns
-- ---------------------------------------------------------------------------

drop view if exists public.post_feed;
create view public.post_feed with (security_invoker = true) as
  select p.id, p.space_id, p.author_id, m.handle as author, m.avatar_answers as author_print, m.flair as author_flair,
         case when p.status = 'removed' and p.author_id <> (select auth.uid()) and not public.is_team() then 'Removed by the team' else p.title end as title,
         case when p.status in ('visible', 'held') or p.author_id = (select auth.uid()) or public.is_team() then p.body else '' end as body,
         p.wish, p.content_note, p.status, p.tag, p.pinned, p.search, p.created_at, p.edited_at, p.last_activity_at,
         s.slug as space_slug, s.name as space_name, s.created_by as space_host,
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible') as reply_count,
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'same') as same_count,
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'care') as care_count,
         exists (select 1 from public.reactions r where r.post_id = p.id and r.kind = 'same' and r.user_id = (select auth.uid())) as i_said_same,
         exists (select 1 from public.reactions r where r.post_id = p.id and r.kind = 'care' and r.user_id = (select auth.uid())) as i_sent_care,
         exists (select 1 from public.saved_posts sp where sp.post_id = p.id and sp.user_id = (select auth.uid())) as i_saved
    from public.posts p
    join public.community_members m on m.user_id = p.author_id
    join public.spaces s on s.id = p.space_id;

drop view if exists public.reply_feed;
create view public.reply_feed with (security_invoker = true) as
  select c.id, c.post_id, c.parent_id, c.depth, c.author_id, m.handle as author, m.avatar_answers as author_print,
         case when c.status = 'visible' or c.author_id = (select auth.uid()) or public.is_team() then c.body else '' end as body,
         c.status, c.helped, c.created_at, c.edited_at,
         (select count(*) from public.reactions r where r.comment_id = c.id and r.kind = 'same') as same_count,
         exists (select 1 from public.reactions r where r.comment_id = c.id and r.kind = 'same' and r.user_id = (select auth.uid())) as i_said_same
    from public.comments c
    join public.community_members m on m.user_id = c.author_id;

-- Public profile numbers: things you gave, never things you received as popularity.
create or replace view public.member_profiles with (security_invoker = true) as
  select m.user_id, m.handle, m.bio, m.flair, m.avatar_answers, m.created_at, m.chat_requests,
         (select count(*) from public.comments c where c.author_id = m.user_id and c.helped and c.status = 'visible') as helped_count,
         (select count(*) from public.posts p where p.author_id = m.user_id and p.status = 'visible') as post_count
    from public.community_members m
   where m.status = 'active';

revoke all on public.post_feed, public.reply_feed, public.member_profiles from anon;
grant select on public.post_feed, public.reply_feed, public.member_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.award(p_user uuid, p_badge text, p_by uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.member_badges (user_id, badge, awarded_by) values (p_user, p_badge, p_by) on conflict do nothing;
  if found then
    insert into public.notifications (user_id, kind, badge) values (p_user, 'badge', p_badge);
  end if;
end;
$$;
revoke execute on function public.award(uuid, text, uuid) from public, anon, authenticated;

create or replace function public.notify(p_user uuid, p_kind text, p_actor uuid, p_post uuid, p_comment uuid, p_chat uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_user = p_actor then return; end if;
  if p_actor is not null and exists (
    select 1 from public.blocks b where (b.blocker_id = p_user and b.blocked_id = p_actor) or (b.blocker_id = p_actor and b.blocked_id = p_user)
  ) then return; end if;
  insert into public.notifications (user_id, kind, actor_id, post_id, comment_id, chat_id) values (p_user, p_kind, p_actor, p_post, p_comment, p_chat);
end;
$$;
revoke execute on function public.notify(uuid, text, uuid, uuid, uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Badges and notifications from things that already happen
-- ---------------------------------------------------------------------------

create or replace function public.after_member_joined()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select s.founding_open from public.community_settings s limit 1) then
    perform public.award(new.user_id, 'founding');
  end if;
  return new;
end;
$$;
drop trigger if exists community_members_joined on public.community_members;
create trigger community_members_joined after insert on public.community_members for each row execute function public.after_member_joined();

create or replace function public.after_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'visible' then perform public.award(new.author_id, 'first-post'); end if;
  return new;
end;
$$;
drop trigger if exists posts_after on public.posts;
create trigger posts_after after insert or update of status on public.posts for each row execute function public.after_post();

create or replace function public.after_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null and not new.hosted_by_team then perform public.award(new.created_by, 'space-starter'); end if;
  return new;
end;
$$;
drop trigger if exists spaces_after on public.spaces;
create trigger spaces_after after insert on public.spaces for each row execute function public.after_space();

-- Replies notify the person replied to, once the reply is visible.
create or replace function public.after_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if new.status = 'visible' and (tg_op = 'INSERT' or old.status = 'held') then
    if new.parent_id is null then
      select author_id into target from public.posts where id = new.post_id;
    else
      select author_id into target from public.comments where id = new.parent_id;
    end if;
    perform public.notify(target, 'reply', new.author_id, new.post_id, new.id, null);
  end if;
  return new;
end;
$$;
drop trigger if exists comments_after on public.comments;
create trigger comments_after after insert or update of status on public.comments for each row execute function public.after_reply();

create or replace function public.after_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'care' and (select count(*) from public.reactions where user_id = new.user_id and kind = 'care') >= 10 then
    perform public.award(new.user_id, 'good-listener');
  end if;
  return new;
end;
$$;
drop trigger if exists reactions_after on public.reactions;
create trigger reactions_after after insert on public.reactions for each row execute function public.after_reaction();

-- ---------------------------------------------------------------------------
-- Member actions
-- ---------------------------------------------------------------------------

create or replace function public.update_profile(p_bio text, p_flair text[], p_use_print boolean, p_chat_requests text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  if (public.check_words(coalesce(p_bio, ''))).action = 'hold' then
    raise exception 'Please reword your bio';
  end if;
  update public.community_members
     set bio = left(trim(coalesce(p_bio, '')), 200),
         flair = (select coalesce(array_agg(x.f), '{}') from (select distinct f from unnest(coalesce(p_flair, '{}')) f where f ~ '^[a-z0-9-]{2,40}$' limit 3) x),
         avatar_answers = case when p_use_print then (select m.answers from public.mindprints m where m.user_id = me) end,
         chat_requests = case when p_chat_requests = 'nobody' then 'nobody' else 'members' end
   where user_id = me;
end;
$$;

create or replace function public.toggle_saved(p_post uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  delete from public.saved_posts where user_id = me and post_id = p_post;
  if found then return false; end if;
  insert into public.saved_posts (user_id, post_id) values (me, p_post);
  return true;
end;
$$;

-- The person who posted marks a reply as helpful. It's the only way to earn the Helper badges.
create or replace function public.toggle_helped(p_reply uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  r record;
  total int;
begin
  select c.id, c.author_id, c.helped, c.post_id into r
    from public.comments c join public.posts p on p.id = c.post_id
   where c.id = p_reply and p.author_id = me and c.status = 'visible';
  if r.id is null then raise exception 'Only the person who posted can mark replies as helpful'; end if;
  if r.author_id = me then raise exception 'You can''t mark your own reply'; end if;
  update public.comments set helped = not r.helped where id = p_reply;
  if not r.helped then
    perform public.notify(r.author_id, 'helped', me, r.post_id, r.id, null);
    perform public.award(r.author_id, 'helped-someone');
    select count(*) into total from public.comments where author_id = r.author_id and helped;
    if total >= 10 then perform public.award(r.author_id, 'helper'); end if;
  end if;
  return not r.helped;
end;
$$;

create or replace function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now() where user_id = (select auth.uid()) and read_at is null;
$$;

-- Pinning: the team, or the member who started the space.
create or replace function public.set_pinned(p_post uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  update public.posts p set pinned = p_pinned
    from public.spaces s
   where p.id = p_post and s.id = p.space_id and (public.is_team() or s.created_by = me);
  if not found then raise exception 'Only the team or this space''s host can pin posts'; end if;
  if (select count(*) from public.posts where space_id = (select space_id from public.posts where id = p_post) and pinned) > 3 then
    raise exception 'A space can have up to three pinned posts';
  end if;
end;
$$;

-- Post tags: create_post gains a tag.
create or replace function public.set_post_tag(p_post uuid, p_tag text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.posts set tag = nullif(p_tag, '')
   where id = p_post and author_id = (select auth.uid()) and status in ('visible', 'held');
end;
$$;

-- Chat: send a request with one short hello.
create or replace function public.request_chat(p_handle text, p_hello text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  them record;
  existing record;
  new_id uuid;
begin
  select user_id, chat_requests, status into them from public.community_members where lower(handle) = lower(p_handle);
  if them.user_id is null or them.status <> 'active' or them.user_id = me then raise exception 'Couldn''t find that member'; end if;
  if public.is_blocked_with(them.user_id) or them.chat_requests = 'nobody' then
    raise exception 'They aren''t taking chat requests right now';
  end if;
  if char_length(trim(coalesce(p_hello, ''))) < 2 or char_length(p_hello) > 300 then
    raise exception 'Say hello in up to 300 characters';
  end if;
  if (public.check_words(p_hello)).action = 'hold' then raise exception 'Please reword your hello'; end if;
  if (select count(*) from public.chats where requester_id = me and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can send five chat requests a day';
  end if;
  select * into existing from public.chats
   where least(requester_id, recipient_id) = least(me, them.user_id) and greatest(requester_id, recipient_id) = greatest(me, them.user_id);
  if existing.id is not null then
    if existing.status in ('requested', 'active') then return existing.id; end if;
    raise exception 'They aren''t taking chat requests from you right now';
  end if;
  insert into public.chats (requester_id, recipient_id) values (me, them.user_id) returning id into new_id;
  insert into public.chat_messages (chat_id, sender_id, body) values (new_id, me, trim(p_hello));
  perform public.notify(them.user_id, 'chat-request', me, null, null, new_id);
  return new_id;
end;
$$;

create or replace function public.answer_chat(p_chat uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  c record;
begin
  update public.chats set status = case when p_accept then 'active' else 'declined' end
   where id = p_chat and recipient_id = me and status = 'requested'
  returning * into c;
  if c.id is null then raise exception 'That request has already been answered'; end if;
  if p_accept then perform public.notify(c.requester_id, 'chat-accepted', me, null, null, c.id); end if;
end;
$$;

create or replace function public.close_chat(p_chat uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.chats set status = 'closed' where id = p_chat and (select auth.uid()) in (requester_id, recipient_id);
end;
$$;

create or replace function public.send_chat_message(p_chat uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  c record;
  other uuid;
  verdict record;
  new_id uuid;
begin
  select * into c from public.chats where id = p_chat and me in (requester_id, recipient_id);
  if c.id is null or c.status <> 'active' then raise exception 'This chat isn''t open'; end if;
  other := case when c.requester_id = me then c.recipient_id else c.requester_id end;
  if public.is_blocked_with(other) then raise exception 'This chat isn''t open'; end if;
  if char_length(trim(coalesce(p_body, ''))) < 1 then raise exception 'Write something first'; end if;
  if (select count(*) from public.chat_messages where sender_id = me and created_at > now() - interval '1 minute') >= 15 then
    raise exception 'Slow down a little';
  end if;
  select * into verdict from public.check_words(p_body);
  insert into public.chat_messages (chat_id, sender_id, body, status)
  values (p_chat, me, left(trim(p_body), 2000), case when verdict.action = 'hold' then 'held' else 'visible' end)
  returning id into new_id;
  if verdict.action is not null then
    insert into public.community_reports (chat_message_id, reason, note)
    values (new_id, case verdict.action when 'hold' then 'auto-hold' else 'auto-care' end, verdict.why);
  end if;
  if verdict.action is distinct from 'hold' then
    update public.chats set last_message_at = now() where id = p_chat;
    -- One unread notification per chat is enough.
    if not exists (select 1 from public.notifications where user_id = other and chat_id = p_chat and kind = 'chat-message' and read_at is null) then
      perform public.notify(other, 'chat-message', me, null, null, p_chat);
    end if;
  end if;
  insert into public.chat_reads (chat_id, user_id) values (p_chat, me) on conflict (chat_id, user_id) do update set read_at = now();
  return new_id;
end;
$$;

create or replace function public.mark_chat_read(p_chat uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.chats where id = p_chat and me in (requester_id, recipient_id)) then return; end if;
  insert into public.chat_reads (chat_id, user_id) values (p_chat, me) on conflict (chat_id, user_id) do update set read_at = now();
  update public.notifications set read_at = now() where user_id = me and chat_id = p_chat and read_at is null;
end;
$$;

create or replace function public.report_chat_message(p_message uuid, p_reason text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (
    select 1 from public.chat_messages m join public.chats c on c.id = m.chat_id
     where m.id = p_message and me in (c.requester_id, c.recipient_id) and m.sender_id <> me
  ) then raise exception 'You can only report messages sent to you'; end if;
  if p_reason not in ('unkind', 'harassment', 'hate', 'sexual', 'spam', 'personal-info', 'under-18', 'worried', 'other') then
    raise exception 'Please choose a reason';
  end if;
  insert into public.community_reports (reporter_id, chat_message_id, reason, note)
  values (me, p_message, p_reason, nullif(left(trim(coalesce(p_note, '')), 1000), ''));
end;
$$;

-- Team: award or remove a badge they give by hand.
create or replace function public.mod_award(p_member uuid, p_badge text, p_give boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_badge not in ('kindness', 'host', 'one-year') then raise exception 'That badge is earned, not given'; end if;
  if p_give then
    perform public.award(p_member, p_badge, (select auth.uid()));
  else
    delete from public.member_badges where user_id = p_member and badge = p_badge;
  end if;
  insert into public.mod_actions (actor_id, action, member_id, note)
  values ((select auth.uid()), case when p_give then 'award ' else 'remove award ' end || p_badge, p_member, null);
end;
$$;

-- Team: remove or approve a held or reported chat message.
create or replace function public.mod_set_chat_message(p_message uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_status not in ('visible', 'removed') then raise exception 'Unknown status'; end if;
  if not exists (select 1 from public.community_reports where chat_message_id = p_message) then
    raise exception 'The team can only act on reported messages';
  end if;
  update public.chat_messages set status = p_status where id = p_message;
  update public.community_reports set status = 'actioned', handled_by = (select auth.uid()), handled_at = now()
   where chat_message_id = p_message and status = 'open';
  insert into public.mod_actions (actor_id, action, note) values ((select auth.uid()), 'chat message ' || p_status, p_message::text);
end;
$$;

-- create_post with a tag (replaces the five-argument version).
create or replace function public.create_post(p_space uuid, p_title text, p_body text, p_wish text, p_content_note text, p_tag text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  new_id := public.create_post(p_space, p_title, p_body, p_wish, p_content_note);
  if p_tag in ('question', 'win', 'vent', 'tip', 'funny', 'story') then
    update public.posts set tag = p_tag where id = new_id;
  end if;
  return new_id;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'update_profile(text, text[], boolean, text)', 'toggle_saved(uuid)', 'toggle_helped(uuid)', 'mark_notifications_read()',
    'set_pinned(uuid, boolean)', 'set_post_tag(uuid, text)', 'request_chat(text, text)', 'answer_chat(uuid, boolean)',
    'close_chat(uuid)', 'send_chat_message(uuid, text)', 'mark_chat_read(uuid)', 'report_chat_message(uuid, text, text)',
    'mod_award(uuid, text, boolean)', 'mod_set_chat_message(uuid, text)', 'create_post(uuid, text, text, text, text, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
