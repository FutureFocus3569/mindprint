-- Ready for lots of people: indexes for the busiest lookups, a cheaper badge
-- check, space moderators (like subreddit mods), and deleting your account.

-- ---------------------------------------------------------------------------
-- Indexes. Found by load-testing with 20,000 members and 100,000 posts.
-- ---------------------------------------------------------------------------

-- Badge check and "what did I react to" lookups (was a full scan on every reaction).
create index if not exists reactions_user_idx on public.reactions (user_id, kind);
-- Rate limits and profile pages look up someone's recent posts and replies.
create index if not exists posts_author_recent_idx on public.posts (author_id, created_at desc);
create index if not exists comments_author_recent_idx on public.comments (author_id, created_at desc);
drop index if exists public.posts_author_idx;
drop index if exists public.comments_author_idx;
-- "Everything" feed sorted by newest.
create index if not exists posts_created_idx on public.posts (created_at desc);
-- Chat lists for either side of a chat, and the daily request limit.
create index if not exists chats_requester_idx on public.chats (requester_id, created_at desc);
create index if not exists chats_recipient_idx on public.chats (recipient_id, status);
create index if not exists chat_messages_sender_idx on public.chat_messages (sender_id, created_at desc);
-- Unread notifications.
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;
-- Rate limit on reports.
create index if not exists community_reports_reporter_idx on public.community_reports (reporter_id, created_at desc);
-- Spaces someone started (daily limit).
create index if not exists spaces_created_by_idx on public.spaces (created_by, created_at desc);

-- The Good listener badge: only count once, and stop counting at 10.
create or replace function public.after_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'care'
     and not exists (select 1 from public.member_badges where user_id = new.user_id and badge = 'good-listener')
     and (select count(*) from (select 1 from public.reactions where user_id = new.user_id and kind = 'care' limit 10) t) >= 10 then
    perform public.award(new.user_id, 'good-listener');
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Space moderators. A space's host can ask up to five members of the space to
-- help look after it. Hosts and moderators can remove or restore posts and
-- replies in that space, and pin posts. Everything they do is logged for the
-- team, and the team can still overrule them.
-- ---------------------------------------------------------------------------

create table if not exists public.space_moderators (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (space_id, user_id)
);
create index if not exists space_moderators_user_idx on public.space_moderators (user_id);
alter table public.space_moderators enable row level security;
drop policy if exists "Members see who looks after a space" on public.space_moderators;
create policy "Members see who looks after a space" on public.space_moderators
  for select to authenticated using ((select public.can_use_community()));
revoke all on public.space_moderators from anon;
grant select on public.space_moderators to authenticated;

create or replace function public.can_moderate_space(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_team()
      or exists (select 1 from public.spaces s where s.id = p_space and s.created_by = (select auth.uid()))
      or exists (select 1 from public.space_moderators m where m.space_id = p_space and m.user_id = (select auth.uid()));
$$;
revoke execute on function public.can_moderate_space(uuid) from public, anon;
grant execute on function public.can_moderate_space(uuid) to authenticated;

create or replace function public.set_space_moderator(p_space uuid, p_handle text, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  who uuid;
begin
  if not (public.is_team() or exists (select 1 from public.spaces where id = p_space and created_by = me)) then
    raise exception 'Only this space''s host can choose moderators';
  end if;
  select user_id into who from public.community_members where lower(handle) = lower(trim(p_handle)) and status = 'active';
  if who is null then raise exception 'There''s no member with that name'; end if;
  if p_on then
    if not exists (select 1 from public.space_members where space_id = p_space and user_id = who) then
      raise exception 'They need to join the space first';
    end if;
    if (select count(*) from public.space_moderators where space_id = p_space) >= 5 then
      raise exception 'A space can have up to five moderators';
    end if;
    insert into public.space_moderators (space_id, user_id, added_by) values (p_space, who, me) on conflict do nothing;
  else
    delete from public.space_moderators where space_id = p_space and user_id = who;
  end if;
  insert into public.mod_actions (actor_id, action, member_id, space_id)
  values (me, case when p_on then 'add space moderator' else 'remove space moderator' end, who, p_space);
end;
$$;
revoke execute on function public.set_space_moderator(uuid, text, boolean) from public, anon;
grant execute on function public.set_space_moderator(uuid, text, boolean) to authenticated;

-- Hosts and moderators remove or restore posts and replies in their own space.
create or replace function public.space_mod_set_status(p_post uuid, p_reply uuid, p_status text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  sp uuid;
begin
  if p_status not in ('visible', 'removed') then raise exception 'Unknown status'; end if;
  if p_post is not null then
    select space_id into sp from public.posts where id = p_post;
  else
    select p.space_id into sp from public.comments c join public.posts p on p.id = c.post_id where c.id = p_reply;
  end if;
  if sp is null or not public.can_moderate_space(sp) then raise exception 'Only this space''s host or moderators can do this'; end if;
  -- Held posts wait for the team: a space moderator can't approve what the safety check held back.
  if p_post is not null then
    update public.posts set status = p_status where id = p_post and status in ('visible', 'removed');
  else
    update public.comments set status = p_status where id = p_reply and status in ('visible', 'removed');
  end if;
  if not found then raise exception 'This one is waiting for the team, so it can''t be changed here'; end if;
  insert into public.mod_actions (actor_id, action, post_id, comment_id, space_id, note)
  values (me, case p_status when 'visible' then 'space restore' else 'space remove' end, p_post, p_reply, sp, left(p_note, 300));
end;
$$;
revoke execute on function public.space_mod_set_status(uuid, uuid, text, text) from public, anon;
grant execute on function public.space_mod_set_status(uuid, uuid, text, text) to authenticated;

-- Moderators can pin too.
create or replace function public.set_pinned(p_post uuid, p_pinned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  sp uuid;
begin
  select space_id into sp from public.posts where id = p_post;
  if sp is null or not public.can_moderate_space(sp) then
    raise exception 'Only the team or this space''s host or moderators can pin posts';
  end if;
  update public.posts set pinned = p_pinned where id = p_post;
  if (select count(*) from public.posts where space_id = sp and pinned) > 3 then
    raise exception 'A space can have up to three pinned posts';
  end if;
end;
$$;

-- Moderators see what happens in their spaces.
drop policy if exists "Space moderators read their space's log" on public.mod_actions;
create policy "Space moderators read their space's log" on public.mod_actions
  for select to authenticated using (space_id is not null and public.can_moderate_space(space_id));
grant select on public.mod_actions to authenticated;

-- ---------------------------------------------------------------------------
-- Delete my account. Removes the sign-in and everything the member wrote:
-- posts, replies, chats, reactions, badges and notifications. Paid report
-- orders go with the account too. It can't be undone.
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account(p_confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'Please sign in first'; end if;
  if p_confirm is distinct from 'DELETE' then raise exception 'Type DELETE to confirm'; end if;
  delete from auth.users where id = me;
end;
$$;
revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

-- Removals now come from the team or a space's moderators.
create or replace view public.post_feed with (security_invoker = true) as
  select p.id, p.space_id, p.author_id, m.handle as author, m.avatar_answers as author_print, m.flair as author_flair,
         case when p.status = 'removed' and p.author_id <> (select auth.uid()) and not public.is_team() then 'Removed by a moderator' else p.title end as title,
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


grant select on public.post_feed to authenticated;
