-- The community: topic spaces, posts, threaded replies, Same / Sending care reactions,
-- reports, blocks and moderation. 18+ members only.
--
-- Security model
--   * Members only ever READ tables directly, and row-level security decides what they see.
--   * Every write goes through a security-definer function below, which checks the rules
--     (signed in, 18+, agreed to the guidelines, not suspended, rate limits, kindness check).
--   * The community stays team-only until the team switches it open (community_settings.open).

-- ---------------------------------------------------------------------------
-- The 18+ tick at sign-in was saved only on the sign-in record. Copy it to the
-- profile (for new and existing accounts) so the community can check it.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, adult_confirmed_at)
  values (new.id, case when (new.raw_user_meta_data ->> 'adult_confirmed') = 'true' then now() end)
  on conflict do nothing;
  return new;
end;
$$;

update public.profiles p
   set adult_confirmed_at = coalesce(u.created_at, now())
  from auth.users u
 where u.id = p.id
   and p.adult_confirmed_at is null
   and (u.raw_user_meta_data ->> 'adult_confirmed') = 'true';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.community_settings (
  id boolean primary key default true check (id),
  open boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.community_settings (id) values (true) on conflict do nothing;

-- A member's public community identity. Separate from their private profile and email.
create table if not exists public.community_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null check (handle ~ '^[A-Za-z0-9][A-Za-z0-9_-]{1,22}[A-Za-z0-9]$'),
  guidelines_accepted_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'suspended')),
  suspended_reason text,
  replies_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists community_members_handle_idx on public.community_members (lower(handle));

create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 48),
  name text not null check (char_length(name) between 3 and 48),
  about text not null check (char_length(about) between 10 and 280),
  rule text not null default '' check (char_length(rule) <= 200),
  about_a_label boolean not null default false,
  hosted_by_team boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  status text not null default 'open' check (status in ('open', 'hidden')),
  created_at timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);
create index if not exists space_members_user_idx on public.space_members (user_id);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null references public.community_members (user_id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  body text not null default '' check (char_length(body) <= 6000),
  wish text not null default 'anything' check (wish in ('just-listen', 'reassurance', 'ideas', 'anything')),
  content_note text check (content_note is null or char_length(content_note) between 2 and 60),
  status text not null default 'visible' check (status in ('visible', 'held', 'removed', 'deleted')),
  hold_reason text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  last_activity_at timestamptz not null default now()
);
create index if not exists posts_space_idx on public.posts (space_id, created_at desc);
create index if not exists posts_activity_idx on public.posts (last_activity_at desc);
create index if not exists posts_author_idx on public.posts (author_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  depth smallint not null default 0 check (depth between 0 and 3),
  author_id uuid not null references public.community_members (user_id) on delete cascade,
  body text not null check (char_length(body) <= 3000),
  status text not null default 'visible' check (status in ('visible', 'held', 'removed', 'deleted')),
  hold_reason text,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create index if not exists comments_author_idx on public.comments (author_id);
create index if not exists comments_parent_idx on public.comments (parent_id);

-- "Same" and "Sending care". No likes, no downvotes, never used for sorting.
create table if not exists public.reactions (
  id bigint generated always as identity primary key,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  kind text not null check (kind in ('same', 'care')),
  created_at timestamptz not null default now(),
  check ((post_id is null) <> (comment_id is null))
);
create unique index if not exists reactions_post_once on public.reactions (post_id, user_id, kind) where post_id is not null;
create unique index if not exists reactions_comment_once on public.reactions (comment_id, user_id, kind) where comment_id is not null;
create index if not exists reactions_comment_idx on public.reactions (comment_id) where comment_id is not null;

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id) on delete set null,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  reason text not null check (reason in ('unkind', 'harassment', 'hate', 'sexual', 'spam', 'personal-info', 'under-18', 'worried', 'other', 'auto-care', 'auto-hold')),
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  check ((post_id is null) <> (comment_id is null))
);
create index if not exists community_reports_open_idx on public.community_reports (status, created_at);

-- Words and phrases that hold a post for the team to read ('hold'), or let it through but
-- tell the team someone may need support ('care'). Postgres regular expressions, case-insensitive.
create table if not exists public.community_watchwords (
  id bigint generated always as identity primary key,
  pattern text not null unique,
  action text not null check (action in ('hold', 'care')),
  why text not null
);

create table if not exists public.mod_actions (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  post_id uuid references public.posts (id) on delete set null,
  comment_id uuid references public.comments (id) on delete set null,
  member_id uuid references auth.users (id) on delete set null,
  space_id uuid references public.spaces (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

-- Signed in, has a community identity, not suspended, and the community is open (or they're team).
create or replace function public.can_use_community()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.community_members m
     where m.user_id = (select auth.uid()) and m.status = 'active'
  ) and (
    (select s.open from public.community_settings s limit 1) or public.is_team()
  );
$$;

create or replace function public.is_blocked_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
     where (b.blocker_id = (select auth.uid()) and b.blocked_id = other)
        or (b.blocker_id = other and b.blocked_id = (select auth.uid()))
  );
$$;

revoke execute on function public.can_use_community() from public, anon;
revoke execute on function public.is_blocked_with(uuid) from public, anon;
grant execute on function public.can_use_community() to authenticated;
grant execute on function public.is_blocked_with(uuid) to authenticated;

-- Raises a friendly error unless the caller can take part.
create or replace function public.require_member()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Please sign in first' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.profiles p where p.id = me and p.adult_confirmed_at is not null) then
    raise exception 'The community is for adults 18 and over' using errcode = 'P0001';
  end if;
  if not public.can_use_community() then
    raise exception 'You can''t post in the community right now' using errcode = 'P0001';
  end if;
  return me;
end;
$$;
revoke execute on function public.require_member() from public, anon, authenticated;

-- The kindness check. Returns 'hold', 'care' or null, and why.
create or replace function public.check_words(t text, out action text, out why text)
language sql
stable
security definer
set search_path = ''
as $$
  select w.action, w.why
    from public.community_watchwords w
   where t ~* w.pattern
   order by case w.action when 'hold' then 0 else 1 end
   limit 1;
$$;
revoke execute on function public.check_words(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security: reading
-- ---------------------------------------------------------------------------

alter table public.community_settings enable row level security;
alter table public.community_members enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.blocks enable row level security;
alter table public.community_reports enable row level security;
alter table public.community_watchwords enable row level security;
alter table public.mod_actions enable row level security;

-- Nobody writes these tables directly; the functions below do.
revoke insert, update, delete on public.community_settings, public.community_members, public.spaces,
  public.space_members, public.posts, public.comments, public.reactions, public.blocks,
  public.community_reports, public.community_watchwords, public.mod_actions from anon, authenticated;
revoke select on public.community_settings, public.community_members, public.spaces,
  public.space_members, public.posts, public.comments, public.reactions, public.blocks,
  public.community_reports, public.community_watchwords, public.mod_actions from anon;
grant select on public.community_settings, public.community_members, public.spaces,
  public.space_members, public.posts, public.comments, public.reactions, public.blocks,
  public.community_reports, public.community_watchwords, public.mod_actions to authenticated;

create policy "Signed-in people read the community switch" on public.community_settings
  for select to authenticated using (true);

create policy "Members see handles" on public.community_members
  for select to authenticated using (user_id = (select auth.uid()) or (select public.can_use_community()));

create policy "Members see open spaces" on public.spaces
  for select to authenticated using ((select public.can_use_community()) and (status = 'open' or (select public.is_team())));

create policy "Members see their own memberships" on public.space_members
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_team()));

create policy "Members read posts" on public.posts
  for select to authenticated using (
    (select public.can_use_community())
    and (
      (select public.is_team())
      or author_id = (select auth.uid())
      or (status in ('visible', 'deleted', 'removed') and not public.is_blocked_with(author_id))
    )
  );

create policy "Members read replies" on public.comments
  for select to authenticated using (
    (select public.can_use_community())
    and (
      (select public.is_team())
      or author_id = (select auth.uid())
      or (status in ('visible', 'deleted', 'removed') and not public.is_blocked_with(author_id))
    )
  );

create policy "Members read reactions" on public.reactions
  for select to authenticated using ((select public.can_use_community()));

create policy "Members read their own blocks" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));

create policy "Team reads reports" on public.community_reports
  for select to authenticated using ((select public.is_team()) or reporter_id = (select auth.uid()));

create policy "Team reads watchwords" on public.community_watchwords
  for select to authenticated using ((select public.is_team()));

create policy "Team reads the moderation log" on public.mod_actions
  for select to authenticated using ((select public.is_team()));

-- Removed and deleted posts keep their place in a conversation but lose their words.
create or replace function public.blank_removed()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'deleted' then
    new.body := '';
    if tg_table_name = 'posts' then new.title := '[deleted]'; new.content_note := null; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists posts_blank on public.posts;
create trigger posts_blank before update on public.posts for each row execute function public.blank_removed();
drop trigger if exists comments_blank on public.comments;
create trigger comments_blank before update on public.comments for each row execute function public.blank_removed();

-- What members may see of a removed post: nothing but the fact it was removed.
create or replace view public.post_feed with (security_invoker = true) as
  select p.id, p.space_id, p.author_id, m.handle as author,
         case when p.status = 'removed' and p.author_id <> (select auth.uid()) and not public.is_team() then 'Removed by the team' else p.title end as title,
         case when p.status in ('visible', 'held') or p.author_id = (select auth.uid()) or public.is_team() then p.body else '' end as body,
         p.wish, p.content_note, p.status, p.created_at, p.edited_at, p.last_activity_at,
         s.slug as space_slug, s.name as space_name,
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible') as reply_count,
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'same') as same_count,
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'care') as care_count,
         exists (select 1 from public.reactions r where r.post_id = p.id and r.kind = 'same' and r.user_id = (select auth.uid())) as i_said_same,
         exists (select 1 from public.reactions r where r.post_id = p.id and r.kind = 'care' and r.user_id = (select auth.uid())) as i_sent_care
    from public.posts p
    join public.community_members m on m.user_id = p.author_id
    join public.spaces s on s.id = p.space_id;

create or replace view public.reply_feed with (security_invoker = true) as
  select c.id, c.post_id, c.parent_id, c.depth, c.author_id, m.handle as author,
         case when c.status = 'visible' or c.author_id = (select auth.uid()) or public.is_team() then c.body
              when c.status = 'removed' then '' else '' end as body,
         c.status, c.created_at, c.edited_at,
         (select count(*) from public.reactions r where r.comment_id = c.id and r.kind = 'same') as same_count,
         exists (select 1 from public.reactions r where r.comment_id = c.id and r.kind = 'same' and r.user_id = (select auth.uid())) as i_said_same
    from public.comments c
    join public.community_members m on m.user_id = c.author_id;

revoke all on public.post_feed, public.reply_feed from anon;
grant select on public.post_feed, public.reply_feed to authenticated;

-- ---------------------------------------------------------------------------
-- Member actions
-- ---------------------------------------------------------------------------

-- Join the community: choose a handle and agree to the guidelines. Adults only.
create or replace function public.join_community(p_handle text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Please sign in first'; end if;
  if not exists (select 1 from public.profiles p where p.id = me and p.adult_confirmed_at is not null) then
    raise exception 'The community is for adults 18 and over';
  end if;
  if p_handle !~ '^[A-Za-z0-9][A-Za-z0-9_-]{1,22}[A-Za-z0-9]$' then
    raise exception 'Use 3 to 24 letters, numbers, dashes or underscores';
  end if;
  if (public.check_words(p_handle)).action = 'hold' then
    raise exception 'Please choose a different name';
  end if;
  if exists (select 1 from public.community_members m where lower(m.handle) = lower(p_handle) and m.user_id <> me) then
    raise exception 'That name is taken. Try another';
  end if;
  insert into public.community_members (user_id, handle) values (me, p_handle)
  on conflict (user_id) do update set handle = excluded.handle, guidelines_accepted_at = now()
    where public.community_members.status = 'active';
end;
$$;

create or replace function public.join_space(p_space uuid, p_join boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  if p_join then
    insert into public.space_members (space_id, user_id)
    select s.id, me from public.spaces s where s.id = p_space and s.status = 'open'
    on conflict do nothing;
  else
    delete from public.space_members where space_id = p_space and user_id = me;
  end if;
end;
$$;

create or replace function public.create_space(p_name text, p_about text, p_rule text, p_about_a_label boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  base text;
  s text;
  n int := 1;
  new_id uuid;
begin
  if (select count(*) from public.spaces where created_by = me and created_at > now() - interval '1 day') >= 2 then
    raise exception 'You can start two spaces a day. Try again tomorrow';
  end if;
  if (public.check_words(coalesce(p_name, '') || ' ' || coalesce(p_about, '') || ' ' || coalesce(p_rule, ''))).action = 'hold' then
    raise exception 'Please reword this. The team reads anything that sounds unkind';
  end if;
  base := trim(both '-' from regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '-', 'g'));
  base := left(base, 40);
  if char_length(base) < 2 then raise exception 'Please give the space a name'; end if;
  s := base;
  while exists (select 1 from public.spaces where slug = s) loop
    n := n + 1;
    s := base || '-' || n;
  end loop;
  insert into public.spaces (slug, name, about, rule, about_a_label, created_by)
  values (s, trim(p_name), trim(p_about), trim(coalesce(p_rule, '')), coalesce(p_about_a_label, false), me)
  returning id into new_id;
  insert into public.space_members (space_id, user_id) values (new_id, me);
  return s;
end;
$$;

create or replace function public.create_post(p_space uuid, p_title text, p_body text, p_wish text, p_content_note text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  verdict record;
  new_id uuid;
begin
  if not exists (select 1 from public.spaces where id = p_space and status = 'open') then
    raise exception 'That space isn''t open';
  end if;
  if (select count(*) from public.posts where author_id = me and created_at > now() - interval '1 hour') >= 6 then
    raise exception 'You''ve posted a lot this hour. Take a breather and try again soon';
  end if;
  select * into verdict from public.check_words(coalesce(p_title, '') || ' ' || coalesce(p_body, ''));
  insert into public.posts (space_id, author_id, title, body, wish, content_note, status, hold_reason)
  values (p_space, me, trim(p_title), trim(coalesce(p_body, '')), coalesce(p_wish, 'anything'),
          nullif(trim(coalesce(p_content_note, '')), ''),
          case when verdict.action = 'hold' then 'held' else 'visible' end,
          case when verdict.action = 'hold' then verdict.why end)
  returning id into new_id;
  if verdict.action is not null then
    insert into public.community_reports (post_id, reason, note)
    values (new_id, case verdict.action when 'hold' then 'auto-hold' else 'auto-care' end, verdict.why);
  end if;
  insert into public.space_members (space_id, user_id) values (p_space, me) on conflict do nothing;
  return new_id;
end;
$$;

create or replace function public.edit_post(p_post uuid, p_title text, p_body text, p_content_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  verdict record;
begin
  select * into verdict from public.check_words(coalesce(p_title, '') || ' ' || coalesce(p_body, ''));
  update public.posts
     set title = trim(p_title), body = trim(coalesce(p_body, '')),
         content_note = nullif(trim(coalesce(p_content_note, '')), ''),
         edited_at = now(),
         status = case when verdict.action = 'hold' then 'held' else status end,
         hold_reason = case when verdict.action = 'hold' then verdict.why else hold_reason end
   where id = p_post and author_id = me and status in ('visible', 'held');
  if not found then raise exception 'You can only edit your own posts'; end if;
  if verdict.action is not null then
    insert into public.community_reports (post_id, reason, note)
    values (p_post, case verdict.action when 'hold' then 'auto-hold' else 'auto-care' end, verdict.why);
  end if;
end;
$$;

create or replace function public.delete_my_post(p_post uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.posts set status = 'deleted' where id = p_post and author_id = (select auth.uid()) and status <> 'removed';
  if not found then raise exception 'You can only delete your own posts'; end if;
end;
$$;

create or replace function public.create_reply(p_post uuid, p_parent uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  post record;
  parent_depth smallint;
  verdict record;
  new_id uuid;
begin
  select id, author_id, wish, status into post from public.posts where id = p_post;
  if post.id is null or post.status <> 'visible' then raise exception 'This post isn''t taking replies'; end if;
  if public.is_blocked_with(post.author_id) then raise exception 'This post isn''t taking replies'; end if;
  if post.wish = 'just-listen' and post.author_id <> me then
    raise exception 'They asked people to just listen. You can still send care';
  end if;
  if char_length(trim(coalesce(p_body, ''))) < 1 then raise exception 'Write something first'; end if;
  if p_parent is not null then
    select depth into parent_depth from public.comments where id = p_parent and post_id = p_post and status = 'visible';
    if parent_depth is null then raise exception 'That reply is gone'; end if;
  end if;
  if (select count(*) from public.comments where author_id = me and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'You''ve replied a lot this hour. Take a breather and try again soon';
  end if;
  select * into verdict from public.check_words(p_body);
  insert into public.comments (post_id, parent_id, depth, author_id, body, status, hold_reason)
  values (p_post, p_parent, least(coalesce(parent_depth + 1, 0), 3), me, trim(p_body),
          case when verdict.action = 'hold' then 'held' else 'visible' end,
          case when verdict.action = 'hold' then verdict.why end)
  returning id into new_id;
  if verdict.action is not null then
    insert into public.community_reports (comment_id, reason, note)
    values (new_id, case verdict.action when 'hold' then 'auto-hold' else 'auto-care' end, verdict.why);
  end if;
  if verdict.action is distinct from 'hold' then
    update public.posts set last_activity_at = now() where id = p_post;
  end if;
  return new_id;
end;
$$;

create or replace function public.delete_my_reply(p_reply uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.comments set status = 'deleted' where id = p_reply and author_id = (select auth.uid()) and status <> 'removed';
  if not found then raise exception 'You can only delete your own replies'; end if;
end;
$$;

-- Turns a reaction on or off. Returns true if it is now on.
create or replace function public.toggle_reaction(p_post uuid, p_reply uuid, p_kind text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  if p_kind not in ('same', 'care') then raise exception 'Unknown reaction'; end if;
  if p_post is not null then
    delete from public.reactions where post_id = p_post and user_id = me and kind = p_kind;
    if found then return false; end if;
    insert into public.reactions (post_id, user_id, kind)
    select p_post, me, p_kind from public.posts where id = p_post and status = 'visible' and not public.is_blocked_with(author_id);
  else
    delete from public.reactions where comment_id = p_reply and user_id = me and kind = p_kind;
    if found then return false; end if;
    insert into public.reactions (comment_id, user_id, kind)
    select p_reply, me, p_kind from public.comments where id = p_reply and status = 'visible' and not public.is_blocked_with(author_id);
  end if;
  return found;
end;
$$;

-- Anyone signed in can report, even if they are suspended or the community is closed.
create or replace function public.report_content(p_post uuid, p_reply uuid, p_reason text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Please sign in first'; end if;
  if p_reason not in ('unkind', 'harassment', 'hate', 'sexual', 'spam', 'personal-info', 'under-18', 'worried', 'other') then
    raise exception 'Please choose a reason';
  end if;
  if (select count(*) from public.community_reports where reporter_id = me and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Thanks. We have your reports and are reading them';
  end if;
  insert into public.community_reports (reporter_id, post_id, comment_id, reason, note)
  values (me, p_post, case when p_post is null then p_reply end, p_reason, nullif(left(trim(coalesce(p_note, '')), 1000), ''));
end;
$$;

-- Block someone by their handle. Their posts and replies disappear for you, and yours for them.
create or replace function public.set_block(p_handle text, p_block boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  other uuid;
begin
  if me is null then raise exception 'Please sign in first'; end if;
  select user_id into other from public.community_members where lower(handle) = lower(p_handle);
  if other is null or other = me then raise exception 'Couldn''t find that member'; end if;
  if p_block then
    insert into public.blocks (blocker_id, blocked_id) values (me, other) on conflict do nothing;
  else
    delete from public.blocks where blocker_id = me and blocked_id = other;
  end if;
end;
$$;

create or replace function public.mark_replies_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.community_members set replies_seen_at = now() where user_id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Team actions (each one is logged)
-- ---------------------------------------------------------------------------

create or replace function public.mod_set_status(p_post uuid, p_reply uuid, p_status text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_status not in ('visible', 'removed') then raise exception 'Unknown status'; end if;
  if p_post is not null then
    update public.posts set status = p_status, hold_reason = null where id = p_post and status <> 'deleted';
  else
    update public.comments set status = p_status, hold_reason = null where id = p_reply and status <> 'deleted';
  end if;
  update public.community_reports set status = 'actioned', handled_by = (select auth.uid()), handled_at = now()
   where status = 'open' and (post_id = p_post or comment_id = p_reply);
  insert into public.mod_actions (actor_id, action, post_id, comment_id, note)
  values ((select auth.uid()), case p_status when 'visible' then 'approve' else 'remove' end, p_post, p_reply, p_note);
end;
$$;

create or replace function public.mod_dismiss_report(p_report uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.community_reports set status = 'dismissed', handled_by = (select auth.uid()), handled_at = now() where id = p_report;
  insert into public.mod_actions (actor_id, action, note) values ((select auth.uid()), 'dismiss report', p_report::text);
end;
$$;

create or replace function public.mod_suspend(p_member uuid, p_suspend boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.community_members
     set status = case when p_suspend then 'suspended' else 'active' end,
         suspended_reason = case when p_suspend then nullif(trim(coalesce(p_reason, '')), '') end
   where user_id = p_member;
  insert into public.mod_actions (actor_id, action, member_id, note)
  values ((select auth.uid()), case when p_suspend then 'suspend' else 'unsuspend' end, p_member, p_reason);
end;
$$;

create or replace function public.mod_set_space(p_space uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_status not in ('open', 'hidden') then raise exception 'Unknown status'; end if;
  update public.spaces set status = p_status where id = p_space;
  insert into public.mod_actions (actor_id, action, space_id) values ((select auth.uid()), 'space ' || p_status, p_space);
end;
$$;

create or replace function public.mod_set_open(p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.community_settings set open = p_open, updated_at = now() where id;
  insert into public.mod_actions (actor_id, action) values ((select auth.uid()), case when p_open then 'open community' else 'close community' end);
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'join_community(text)', 'join_space(uuid, boolean)', 'create_space(text, text, text, boolean)',
    'create_post(uuid, text, text, text, text)', 'edit_post(uuid, text, text, text)', 'delete_my_post(uuid)',
    'create_reply(uuid, uuid, text)', 'delete_my_reply(uuid)', 'toggle_reaction(uuid, uuid, text)',
    'report_content(uuid, uuid, text, text)', 'set_block(text, boolean)', 'mark_replies_seen()',
    'mod_set_status(uuid, uuid, text, text)', 'mod_dismiss_report(uuid)', 'mod_suspend(uuid, boolean, text)',
    'mod_set_space(uuid, text)', 'mod_set_open(boolean)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Starting content: the spaces from the preview, hosted by the team. No invented posts.
-- ---------------------------------------------------------------------------

insert into public.spaces (slug, name, about, rule, about_a_label, hosted_by_team) values
  ('aphantasia-and-art', 'Aphantasia & art', 'Making things when your mind''s eye is dark.', 'Be kind. No advice unless someone asks for it.', false, true),
  ('low-effort-food', 'Low-effort food', 'Eating when cooking feels like too much, for whatever reason. Safe foods welcome.', 'Every kitchen counts, including the same meal every day.', false, true),
  ('quiet-corner', 'Quiet corner', 'Just being here. Short posts, gentle replies.', 'You never have to explain yourself here.', false, true),
  ('deep-interests', 'Deep interests', 'The things you could talk about for hours. Info-dumping welcome.', 'Info-dumping is welcome here.', false, true),
  ('sensory-life', 'Sensory life', 'Sounds, textures, lights and labels. What gets too much and what helps.', 'Every body is different. No judging what bothers people.', false, true),
  ('that-awkward-moment', 'That awkward moment', 'Your own awkward or funny moments. Laughing with, never at.', 'Share your own stories, not other people''s.', false, true),
  ('time-and-plans', 'Time and plans', 'Losing track of time, starting things, finishing things, and the tricks that help.', 'No productivity shaming.', false, true),
  ('faces-and-names', 'Faces and names', 'For anyone who struggles to recognise faces or remember names.', 'Be kind. Everyone forgets differently.', false, true)
on conflict (slug) do nothing;

insert into public.community_watchwords (pattern, action, why) values
  ('\m(suicid\w*|kill (my|him|her)self|end (it all|my life)|self[- ]?harm\w*|cutting myself|don''?t want to (live|be here)|want to die)\M', 'care', 'They may be going through something serious. Consider checking in.'),
  ('\m(abused?|assaulted|unsafe at home)\M', 'care', 'They mention harm or feeling unsafe.'),
  ('\m(retard\w*|spaz|spastic|mong|autist(ic)? (trash|freak))\M', 'hold', 'Slur or insult.'),
  ('\m(kill yourself|kys|go die|nobody would miss you)\M', 'hold', 'Telling someone to harm themselves.'),
  ('\m(you are|you''re) (so )?(stupid|pathetic|disgusting|worthless|a freak)\M', 'hold', 'Unkind about another person.'),
  ('\m(onlyfans|telegram me|whatsapp me|dm me for|crypto|forex|cashapp)\M', 'hold', 'Looks like spam or moving people off the site.'),
  ('\m(nudes?|sexting|send pics)\M', 'hold', 'Sexual content.'),
  ('\m(i''?m|i am) (1[0-7]|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)( years old| yo|y/o)?\M', 'hold', 'May be under 18.')
on conflict (pattern) do nothing;
