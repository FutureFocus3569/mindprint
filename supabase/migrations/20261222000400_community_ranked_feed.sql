-- A Reddit-style home feed: Hot and Top sorting, and how busy each space is.

-- Hot: "Same" counts like an upvote, replies count double (a conversation is
-- worth more than a nod), and everything cools down with age, so a new post
-- with a few Sames can sit above an old one with many.
-- Top: the most Sames and replies in the last 7 days.
-- Runs as the caller, so every row-level rule on posts still applies.
-- Step 1: pick the winning post ids. Counting is done here, in one pass on the
-- base tables, because counting through every row-level rule is slow at scale.
-- It returns ids and scores only. It still leaves out anything the caller must
-- not see: unpublished, held or removed posts, and people they've blocked.
create or replace function public.ranked_post_ids(p_sort text, p_space_ids uuid[], p_tag text, p_limit int)
returns table (id uuid, score float8)
language sql stable security definer
set search_path = ''
as $$
  with blocked as (
    select coalesce(array_agg(case when b.blocker_id = auth.uid() then b.blocked_id else b.blocker_id end), '{}') as ids
    from public.blocks b where b.blocker_id = auth.uid() or b.blocked_id = auth.uid()
  ),
  cand as (
    select p.id, p.created_at
    from public.posts p, blocked
    where public.can_use_community()
      and p.status = 'visible'
      and p.created_at <= now()
      and p.created_at > now() - case when p_sort = 'top' then interval '7 days' else interval '30 days' end
      and (p_space_ids is null or p.space_id = any (p_space_ids))
      and (p_tag is null or p.tag = p_tag)
      and not p.author_id = any (blocked.ids)
    order by p.created_at desc
    -- Only the most recent posts are scored, so the feed stays fast however big it grows.
    limit case when p_sort = 'top' then 3000 else 1000 end
  ),
  rx as (
    select r.post_id, count(*) filter (where r.kind = 'same') as same, count(*) filter (where r.kind = 'care') as care
    from public.reactions r where r.post_id in (select cand.id from cand) group by r.post_id
  ),
  cm as (
    select c.post_id, count(*) as n
    from public.comments c where c.post_id in (select cand.id from cand) and c.status = 'visible' group by c.post_id
  )
  select cand.id,
    case when p_sort = 'top'
      then (coalesce(rx.same, 0) + coalesce(cm.n, 0))::float8
      else (coalesce(rx.same, 0) + 2 * coalesce(cm.n, 0) + coalesce(rx.care, 0) + 1)::float8
           / power(extract(epoch from now() - cand.created_at) / 3600.0 + 2, 1.5)
    end as score
  from cand left join rx on rx.post_id = cand.id left join cm on cm.post_id = cand.id
  order by score desc, cand.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
$$;

revoke all on function public.ranked_post_ids(text, uuid[], text, int) from public, anon;
grant execute on function public.ranked_post_ids(text, uuid[], text, int) to authenticated;

-- Step 2: full post cards for those ids, through the normal feed and all its
-- row-level rules, in ranked order.
create or replace function public.ranked_posts(p_sort text, p_space_ids uuid[] default null, p_tag text default null, p_limit int default 30)
returns setof public.post_feed
language plpgsql stable
set search_path = ''
as $$
declare
  ids uuid[];
begin
  select array_agg(r.id order by r.score desc) into ids from public.ranked_post_ids(p_sort, p_space_ids, p_tag, p_limit) r;
  return query
    select f.* from public.post_feed f
    where f.id = any (coalesce(ids, '{}'))
    order by array_position(ids, f.id);
end;
$$;

revoke all on function public.ranked_posts(text, uuid[], text, int) from public, anon;
grant execute on function public.ranked_posts(text, uuid[], text, int) to authenticated;

-- How many people have joined each open space, and how many posts it had this
-- week. Members can only read their own memberships, so this counts for them.
-- Counts only: never who the members are.
create or replace function public.space_stats()
returns table (space_id uuid, members bigint, posts_this_week bigint)
language sql stable security definer
set search_path = ''
as $$
  select s.id,
         (select count(*) from public.space_members m where m.space_id = s.id),
         (select count(*) from public.posts p where p.space_id = s.id and p.status = 'visible'
            and p.created_at > now() - interval '7 days' and p.created_at <= now())
  from public.spaces s
  where s.status = 'open' and public.can_use_community();
$$;

revoke all on function public.space_stats() from public, anon;
grant execute on function public.space_stats() to authenticated;
