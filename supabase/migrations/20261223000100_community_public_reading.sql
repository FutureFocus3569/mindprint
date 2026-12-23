-- Public reading: people can read posts in some spaces without signing in.
--
-- * Each space is either public or members-only. New spaces start members-only.
-- * A space only shows posts written after it became public (public_since), so
--   switching a space to public never exposes posts written while it was private.
-- * Visitors read through the functions below only. They never get direct access
--   to tables, so profiles, member lists, reactions, chats, search and held or
--   removed content stay members-only.
-- * Nothing is public while the community itself is closed.
-- * Posts with a content note stay members-only.

alter table public.spaces
  add column if not exists is_public boolean not null default false,
  add column if not exists public_since timestamptz;

-- Starter spaces open to readers, except the more sensitive ones.
update public.spaces
   set is_public = true, public_since = coalesce(public_since, now())
 where slug in ('colic-and-unsettled-babies', 'baby-and-toddler-sleep', 'feeding-and-solids',
                'pregnancy-and-newborn', 'toddler-behaviour')
   and not is_public;

-- One rule for "can a visitor read this post".
create or replace function public.post_is_public(p public.posts)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p.status = 'visible'
     and p.created_at <= now()
     and p.content_note is null
     and (select s.open from public.community_settings s limit 1)
     and exists (
       select 1 from public.spaces s
        where s.id = p.space_id and s.status = 'open' and s.is_public
          and s.public_since is not null and p.created_at >= s.public_since)
     and exists (
       select 1 from public.community_members m where m.user_id = p.author_id and m.status = 'active');
$$;
revoke all on function public.post_is_public(public.posts) from public, anon, authenticated;

-- Public spaces, with how many public posts each has.
create or replace function public.public_spaces()
returns table (slug text, name text, about text, rule text, post_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select s.slug, s.name, s.about, s.rule,
         (select count(*) from public.posts p where p.space_id = s.id and public.post_is_public(p))
    from public.spaces s
   where s.status = 'open' and s.is_public
     and (select c.open from public.community_settings c limit 1)
   order by s.hosted_by_team desc, s.name;
$$;

-- Newest public posts, in one space or across all public spaces. Pages by created_at.
create or replace function public.public_posts(p_space text default null, p_before timestamptz default null, p_limit int default 20)
returns table (id uuid, space_slug text, space_name text, author text, title text, body text, tag text,
               wish text, created_at timestamptz, edited_at timestamptz, last_activity_at timestamptz,
               reply_count bigint, same_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, s.slug, s.name, m.handle, p.title, p.body, p.tag, p.wish, p.created_at, p.edited_at, p.last_activity_at,
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible'),
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'same')
    from public.posts p
    join public.spaces s on s.id = p.space_id
    join public.community_members m on m.user_id = p.author_id
   where (p_space is null or s.slug = p_space)
     and (p_before is null or p.created_at < p_before)
     and public.post_is_public(p)
   order by p.created_at desc
   limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

-- One public post. Returns nothing if it isn't public (any more).
create or replace function public.public_post(p_id uuid)
returns table (id uuid, space_slug text, space_name text, author text, title text, body text, tag text,
               wish text, created_at timestamptz, edited_at timestamptz, last_activity_at timestamptz,
               reply_count bigint, same_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, s.slug, s.name, m.handle, p.title, p.body, p.tag, p.wish, p.created_at, p.edited_at, p.last_activity_at,
         (select count(*) from public.comments c where c.post_id = p.id and c.status = 'visible'),
         (select count(*) from public.reactions r where r.post_id = p.id and r.kind = 'same')
    from public.posts p
    join public.spaces s on s.id = p.space_id
    join public.community_members m on m.user_id = p.author_id
   where p.id = p_id and public.post_is_public(p);
$$;

-- Visible replies on a public post, from active members, oldest first.
create or replace function public.public_replies(p_post uuid)
returns table (id uuid, parent_id uuid, depth smallint, author text, body text, helped boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.parent_id, c.depth, m.handle, c.body, c.helped, c.created_at
    from public.comments c
    join public.posts p on p.id = c.post_id
    join public.community_members m on m.user_id = c.author_id and m.status = 'active'
   where c.post_id = p_post and c.status = 'visible' and public.post_is_public(p)
   order by c.created_at
   limit 500;
$$;

-- Everything a search engine may list.
create or replace function public.public_sitemap()
returns table (kind text, slug text, id uuid, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  (select 'space', s.slug, null::uuid, null::timestamptz from public.public_spaces() s)
  union all
  (select 'post', s.slug, p.id, coalesce(p.edited_at, p.last_activity_at)
     from public.posts p join public.spaces s on s.id = p.space_id
    where public.post_is_public(p)
    order by p.last_activity_at desc
    limit 45000);
$$;

revoke all on function public.public_spaces(), public.public_posts(text, timestamptz, int), public.public_post(uuid),
                       public.public_replies(uuid), public.public_sitemap() from public;
grant execute on function public.public_spaces(), public.public_posts(text, timestamptz, int), public.public_post(uuid),
                          public.public_replies(uuid), public.public_sitemap() to anon, authenticated;

-- The host or the team can open a space to readers or close it again.
-- Opening (again) only ever shows posts written from that moment on.
create or replace function public.set_space_public(p_space uuid, p_public boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  if not (public.is_team() or exists (select 1 from public.spaces where id = p_space and created_by = me)) then
    raise exception 'Only this space''s host can change who can read it';
  end if;
  update public.spaces
     set is_public = p_public,
         public_since = case when p_public and not is_public then now() else public_since end
   where id = p_space;
end;
$$;
revoke all on function public.set_space_public(uuid, boolean) from public, anon;
grant execute on function public.set_space_public(uuid, boolean) to authenticated;

create index if not exists posts_created_idx on public.posts (created_at desc);
