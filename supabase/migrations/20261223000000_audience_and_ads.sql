-- Who uses the community (in totals), and calm, clearly labelled ads.
--
-- Privacy model
--   * Location is country and region only, never a city or an IP address, and only the latest one.
--     There is no visit history per person: visits add one to a daily and a monthly total.
--   * Age range, gender and interests exist only if a member chooses to give them, and
--     only that member can read their own row. Deleting the answers removes the row.
--   * Interests are ticked from a fixed list with nothing about health. They are never
--     guessed from posts, spaces or anything else someone does.
--   * Advertisers see one saved report of rounded group totals. Groups smaller than
--     ad_settings.min_group are left out. The report can be renewed once a week at most,
--     so nobody can watch it change as one person joins.
--   * Ads are chosen by country and by the space being viewed, never by who the member is.
--     Views and clicks are totals too: who saw or clicked is not recorded.
--   * Everything starts switched off: no ads, no published report, no space carrying ads.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.ad_settings (
  id boolean primary key default true check (id),
  ads_on boolean not null default false,
  report_published boolean not null default false,
  min_group int not null default 100 check (min_group >= 50),
  updated_at timestamptz not null default now()
);
insert into public.ad_settings (id) values (true) on conflict do nothing;

-- The interests members can tick. Change the list here, not in code. Nothing about health.
create table if not exists public.interest_options (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  label text not null check (char_length(label) between 2 and 40),
  sort int not null default 0,
  active boolean not null default true
);
insert into public.interest_options (slug, label, sort) values
  ('food-and-cooking', 'Food and cooking', 1), ('home-and-garden', 'Home and garden', 2),
  ('travel', 'Travel', 3), ('outdoors', 'Outdoors', 4), ('sport', 'Sport', 5),
  ('books', 'Books', 6), ('music', 'Music', 7), ('film-and-tv', 'Film and TV', 8),
  ('gaming', 'Gaming', 9), ('arts-and-crafts', 'Arts and crafts', 10),
  ('technology', 'Technology', 11), ('fashion-and-beauty', 'Fashion and beauty', 12),
  ('money-and-saving', 'Money and saving', 13), ('learning-and-careers', 'Learning and careers', 14),
  ('pets', 'Pets', 15), ('family-activities', 'Family activities', 16), ('cars-and-transport', 'Cars and transport', 17)
on conflict (slug) do nothing;

-- One row per member: roughly where they last visited from, and the day.
create table if not exists public.member_places (
  user_id uuid primary key references public.community_members (user_id) on delete cascade,
  country text not null default 'ZZ' check (country ~ '^[A-Z]{2}$'),
  region text not null default '' check (region ~ '^[A-Z0-9]{0,3}$'),
  first_seen date not null default current_date,
  last_seen date not null default current_date
);
create index if not exists member_places_seen_idx on public.member_places (last_seen);

-- Totals of different people per day and per month. No member ids.
create table if not exists public.activity_totals (
  period text not null check (period in ('day', 'month')),
  starts date not null,
  country text not null,
  region text not null,
  active int not null default 0,
  joined int not null default 0,
  primary key (period, starts, country, region)
);

-- What a member chose to tell us. Private to them.
create table if not exists public.member_audience (
  user_id uuid primary key references public.community_members (user_id) on delete cascade,
  age_band text check (age_band in ('18-24', '25-34', '35-44', '45-54', '55-64', '65+')),
  gender text check (gender in ('woman', 'man', 'non-binary', 'another')),
  interests text[] not null default '{}' check (cardinality(interests) <= 20),
  agreed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audience_reports (
  id bigint generated always as identity primary key,
  made_at timestamptz not null default now(),
  made_by uuid references auth.users (id) on delete set null,
  report jsonb not null
);

create table if not exists public.ad_enquiries (
  id uuid primary key default gen_random_uuid(),
  business text not null check (char_length(business) between 2 and 100),
  contact text not null check (char_length(contact) between 2 and 80),
  email text not null check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and char_length(email) <= 254),
  website text not null default '' check (char_length(website) <= 200),
  message text not null check (char_length(message) between 10 and 1500),
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists ad_enquiries_created_idx on public.ad_enquiries (created_at desc);

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  advertiser text not null check (char_length(advertiser) between 2 and 60),
  paid_by text check (paid_by is null or char_length(paid_by) between 2 and 60),
  headline text not null check (char_length(headline) between 5 and 70),
  body text not null default '' check (char_length(body) <= 160),
  url text not null check (url ~ '^https://[^\s]+$' and char_length(url) <= 500),
  countries text[] not null default '{}',
  spaces uuid[] not null default '{}',
  starts_on date not null default current_date,
  ends_on date not null,
  status text not null default 'draft' check (status in ('draft', 'live', 'paused', 'ended')),
  created_by uuid references auth.users (id) on delete set null,
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists ads_live_idx on public.ads (ends_on) where status = 'live';

-- Spaces the team has said may carry ads. A space not listed here never shows one.
create table if not exists public.ad_spaces (
  space_id uuid primary key references public.spaces (id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  added_at timestamptz not null default now()
);

create table if not exists public.ad_totals (
  ad_id uuid not null references public.ads (id) on delete cascade,
  day date not null default current_date,
  country text not null,
  views int not null default 0,
  clicks int not null default 0,
  primary key (ad_id, day, country)
);

create table if not exists public.ad_reports (
  ad_id uuid not null references public.ads (id) on delete cascade,
  user_id uuid not null references public.community_members (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ad_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Who can read what. Nobody writes these tables directly.
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['ad_settings', 'interest_options', 'member_places', 'activity_totals', 'member_audience',
    'audience_reports', 'ad_enquiries', 'ads', 'ad_spaces', 'ad_totals', 'ad_reports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end;
$$;

grant select on public.interest_options, public.member_places, public.member_audience to authenticated;
grant select on public.ad_settings, public.ad_enquiries, public.ads, public.ad_spaces, public.audience_reports to authenticated;

create policy "Members read the interest list" on public.interest_options for select to authenticated using (true);
create policy "Members read their own place" on public.member_places for select to authenticated using (user_id = (select auth.uid()));
-- Deliberately no team policy: the team sees totals, never one person's answers.
create policy "Members read their own answers" on public.member_audience for select to authenticated using (user_id = (select auth.uid()));
-- Members are told the smallest group size when they choose what to share, so it is read from here.
create policy "Signed-in people read ad settings" on public.ad_settings for select to authenticated using (true);
create policy "Team reads ad enquiries" on public.ad_enquiries for select to authenticated using ((select public.is_team()));
create policy "Team reads ads" on public.ads for select to authenticated using ((select public.is_team()));
create policy "Team reads ad spaces" on public.ad_spaces for select to authenticated using ((select public.is_team()));
create policy "Team reads audience reports" on public.audience_reports for select to authenticated using ((select public.is_team()));

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------

-- Called once when the app opens. Counts each member once a day and once a month.
create or replace function public.record_visit(p_country text, p_region text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  c text := case when upper(coalesce(p_country, '')) ~ '^[A-Z]{2}$' then upper(p_country) else 'ZZ' end;
  r text := case when upper(coalesce(p_region, '')) ~ '^[A-Z0-9]{1,3}$' then upper(p_region) else '' end;
  before date;
  first boolean := false;
  this_month date := date_trunc('month', current_date)::date;
begin
  if me is null or not public.can_use_community() then return; end if;
  if c = 'ZZ' then r := ''; end if;
  insert into public.member_places (user_id, country, region) values (me, c, r) on conflict do nothing;
  if found then
    first := true;
  else
    -- Locks the row, so two tabs opening together still count once.
    select last_seen into before from public.member_places where user_id = me for update;
    if before >= current_date then return; end if;
    update public.member_places set last_seen = current_date,
           country = case when c = 'ZZ' then country else c end,
           region = case when c = 'ZZ' then region else r end
     where user_id = me returning country, region into c, r;
  end if;
  insert into public.activity_totals as t (period, starts, country, region, active, joined)
  values ('day', current_date, c, r, 1, first::int)
  on conflict (period, starts, country, region) do update set active = t.active + 1, joined = t.joined + excluded.joined;
  if first or before < this_month then
    insert into public.activity_totals as t (period, starts, country, region, active, joined)
    values ('month', this_month, c, r, 1, first::int)
    on conflict (period, starts, country, region) do update set active = t.active + 1, joined = t.joined + excluded.joined;
  end if;
end;
$$;

create or replace function public.save_my_audience(p_age text, p_gender text, p_interests text[], p_agree boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
  picks text[];
begin
  if p_agree is distinct from true then raise exception 'Tick the box to say your answers can be counted, or leave this blank'; end if;
  select coalesce(array_agg(o.slug order by o.sort), '{}') into picks
    from public.interest_options o where o.active and o.slug = any (coalesce(p_interests, '{}'));
  if nullif(p_age, '') is null and nullif(p_gender, '') is null and cardinality(picks) = 0 then
    raise exception 'Choose at least one answer, or use Delete my answers';
  end if;
  insert into public.member_audience (user_id, age_band, gender, interests)
  values (me, nullif(p_age, ''), nullif(p_gender, ''), picks)
  on conflict (user_id) do update set age_band = excluded.age_band, gender = excluded.gender,
    interests = excluded.interests, agreed_at = now(), updated_at = now();
end;
$$;

-- Works even for someone whose access is paused: it's their information.
create or replace function public.delete_my_audience()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.member_audience where user_id = (select auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- The report advertisers see: rounded totals, small groups left out
-- ---------------------------------------------------------------------------

create or replace function public.build_audience_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  k int := (select min_group from public.ad_settings);
begin
  return (
    with base as materialized (
      select p.country, p.region, a.user_id is not null as shared, a.age_band, a.gender, a.interests
        from public.member_places p
        join public.community_members m on m.user_id = p.user_id and m.status = 'active'
        left join public.member_audience a on a.user_id = p.user_id
       where p.last_seen > current_date - 30
    ),
    facts as (
      select b.country, v.dim, v.key, count(*) as n
        from base b cross join lateral (values
          ('active', ''), ('shared', case when b.shared then '' end), ('regions', nullif(b.region, '')),
          ('age', b.age_band), ('gender', b.gender)) v (dim, key)
       where v.key is not null
       group by b.country, v.dim, v.key
      union all
      select b.country, 'interests', i.slug, count(*)
        from base b cross join lateral unnest(b.interests) i (slug) group by b.country, i.slug
    ),
    everywhere as (
      select country, dim, key, n from facts
      union all
      select 'ALL', dim, key, sum(n) from facts where dim <> 'regions' group by dim, key
    ),
    -- Too small to share is dropped here, before anything is saved.
    safe as (select country, dim, key, (n / 10)::bigint * 10 as n from everywhere where n >= k),
    dims as (
      select country, dim, jsonb_agg(jsonb_build_object('key', key, 'n', n) order by n desc, key) as rows
        from safe where dim not in ('active', 'shared') group by country, dim
    ),
    places as (
      select s.country, s.n as active,
             (select x.n from safe x where x.country = s.country and x.dim = 'shared') as shared,
             (select coalesce(jsonb_object_agg(d.dim, d.rows), '{}') from dims d where d.country = s.country) as groups
        from safe s where s.dim = 'active' and s.country <> 'ZZ'
    )
    select jsonb_build_object('min_group', k, 'days', 30, 'places',
      coalesce(jsonb_agg(jsonb_build_object('country', country, 'active', active, 'shared', shared, 'groups', groups)
        order by (country = 'ALL') desc, active desc, country), '[]'))
    from places
  );
end;
$$;

-- What the team can preview before publishing. Exactly what advertisers would get.
create or replace function public.preview_audience_report()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  return public.build_audience_report();
end;
$$;

-- The published report, for anyone. Null until the team publishes one.
create or replace function public.published_audience()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select r.report || jsonb_build_object('made_at', r.made_at)
    from public.audience_reports r
   where (select s.report_published from public.ad_settings s)
   order by r.id desc limit 1;
$$;

create or replace function public.mod_publish_audience(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fresh jsonb;
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_on and not exists (select 1 from public.audience_reports where made_at > now() - interval '7 days') then
    fresh := public.build_audience_report();
    if jsonb_array_length(fresh -> 'places') = 0 then
      raise exception 'There aren''t enough members yet to publish numbers safely';
    end if;
    insert into public.audience_reports (made_by, report) values ((select auth.uid()), fresh);
  end if;
  update public.ad_settings set report_published = p_on, updated_at = now() where id;
  insert into public.mod_actions (actor_id, action)
  values ((select auth.uid()), case when p_on then 'publish audience numbers' else 'hide audience numbers' end);
end;
$$;

-- The team's own dashboard: exact totals by place and over time, never people.
create or replace function public.audience_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  return jsonb_build_object(
    'members', (select count(*) from public.community_members),
    'active_30', (select count(*) from public.member_places where last_seen > current_date - 30),
    'active_7', (select count(*) from public.member_places where last_seen > current_date - 7),
    'active_today', (select count(*) from public.member_places where last_seen = current_date),
    'joined_30', (select count(*) from public.community_members where created_at > now() - interval '30 days'),
    'answered', (select count(*) from public.member_audience),
    'places', (select coalesce(jsonb_agg(to_jsonb(x) order by x.active desc, x.country, x.region), '[]') from (
        select country, region, count(*) as active, count(*) filter (where first_seen > current_date - 30) as joined
          from public.member_places where last_seen > current_date - 30 group by country, region) x),
    'days', (select coalesce(jsonb_agg(to_jsonb(x) order by x.starts), '[]') from (
        select starts, sum(active) as active, sum(joined) as joined
          from public.activity_totals where period = 'day' and starts > current_date - 30 group by starts) x),
    'months', (select coalesce(jsonb_agg(to_jsonb(x) order by x.starts), '[]') from (
        select starts, sum(active) as active, sum(joined) as joined
          from public.activity_totals where period = 'month' and starts > current_date - interval '12 months' group by starts) x)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Ads: members' side
-- ---------------------------------------------------------------------------

-- One ad for this page, or none. p_space is null on the home feed.
create or replace function public.pick_ad(p_country text, p_space uuid default null)
returns table (id uuid, advertiser text, paid_by text, headline text, body text, by_country boolean, by_space boolean)
language sql
volatile
security definer
set search_path = ''
as $$
  select a.id, a.advertiser, a.paid_by, a.headline, a.body, cardinality(a.countries) > 0, cardinality(a.spaces) > 0
    from public.ads a
   where (select s.ads_on from public.ad_settings s) and public.can_use_community()
     and a.status = 'live' and current_date between a.starts_on and a.ends_on
     and (cardinality(a.countries) = 0 or upper(p_country) = any (a.countries))
     and case when p_space is null then cardinality(a.spaces) = 0
              else exists (select 1 from public.ad_spaces x where x.space_id = p_space)
                   and (cardinality(a.spaces) = 0 or p_space = any (a.spaces)) end
   order by random() limit 1;
$$;

create or replace function public.count_ad(p_ad uuid, p_country text, p_click boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c text := case when upper(coalesce(p_country, '')) ~ '^[A-Z]{2}$' then upper(p_country) else 'ZZ' end;
  go_to text;
begin
  if not public.can_use_community() then return null; end if;
  select a.url into go_to from public.ads a
   where a.id = p_ad and a.status = 'live' and current_date between a.starts_on and a.ends_on
     and (select s.ads_on from public.ad_settings s);
  if go_to is null then return null; end if;
  insert into public.ad_totals as t (ad_id, country, views, clicks)
  values (p_ad, c, (not p_click)::int, p_click::int)
  on conflict (ad_id, day, country) do update set views = t.views + excluded.views, clicks = t.clicks + excluded.clicks;
  return go_to;
end;
$$;

create or replace function public.report_ad(p_ad uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.require_member();
begin
  insert into public.ad_reports (ad_id, user_id) select a.id, me from public.ads a where a.id = p_ad on conflict do nothing;
end;
$$;

-- Advertisers aren't members, so this one is open to anyone. Capped so it can't be flooded.
create or replace function public.send_ad_enquiry(p_business text, p_contact text, p_email text, p_website text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.ad_enquiries where created_at > now() - interval '1 day') >= 200
     or (select count(*) from public.ad_enquiries where created_at > now() - interval '1 day' and lower(email) = lower(trim(p_email))) >= 3 then
    raise exception 'We''ve had a lot of messages today. Please try again tomorrow';
  end if;
  insert into public.ad_enquiries (business, contact, email, website, message)
  values (trim(p_business), trim(p_contact), trim(p_email), trim(coalesce(p_website, '')), trim(p_message));
end;
$$;

-- ---------------------------------------------------------------------------
-- Ads: the team's side
-- ---------------------------------------------------------------------------

create or replace function public.mod_set_ads_on(p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.ad_settings set ads_on = p_on, updated_at = now() where id;
  insert into public.mod_actions (actor_id, action) values ((select auth.uid()), case when p_on then 'ads on' else 'ads off' end);
end;
$$;

create or replace function public.mod_set_ad_space(p_space uuid, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_on then
    insert into public.ad_spaces (space_id, added_by) values (p_space, (select auth.uid())) on conflict do nothing;
  else
    delete from public.ad_spaces where space_id = p_space;
  end if;
  insert into public.mod_actions (actor_id, action, space_id)
  values ((select auth.uid()), case when p_on then 'allow ads in space' else 'no ads in space' end, p_space);
end;
$$;

create or replace function public.mod_create_ad(p_advertiser text, p_paid_by text, p_headline text, p_body text, p_url text,
  p_countries text[], p_spaces uuid[], p_starts date, p_ends date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if exists (select 1 from unnest(coalesce(p_countries, '{}')) c where c !~ '^[A-Z]{2}$') then
    raise exception 'Check the countries';
  end if;
  if exists (select 1 from unnest(coalesce(p_spaces, '{}')) s where s not in (select space_id from public.ad_spaces)) then
    raise exception 'One of those spaces doesn''t allow ads';
  end if;
  insert into public.ads (advertiser, paid_by, headline, body, url, countries, spaces, starts_on, ends_on, created_by)
  values (trim(p_advertiser), nullif(trim(coalesce(p_paid_by, '')), ''), trim(p_headline), trim(coalesce(p_body, '')), trim(p_url),
          coalesce(p_countries, '{}'), coalesce(p_spaces, '{}'), p_starts, p_ends, (select auth.uid()))
  returning id into new_id;
  return new_id;
end;
$$;

-- The wording of an ad can't change after it's made, so what was approved is what runs.
create or replace function public.mod_set_ad_status(p_ad uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  if p_status not in ('live', 'paused', 'ended') then raise exception 'Unknown status'; end if;
  update public.ads set status = p_status,
         approved_by = case when status = 'draft' and p_status = 'live' then (select auth.uid()) else approved_by end,
         approved_at = case when status = 'draft' and p_status = 'live' then now() else approved_at end
   where id = p_ad and status <> 'ended' and (p_status <> 'paused' or status = 'live');
  if not found then raise exception 'That ad has already ended'; end if;
  insert into public.mod_actions (actor_id, action, note) values ((select auth.uid()), 'ad ' || p_status, p_ad::text);
end;
$$;

create or replace function public.mod_set_enquiry(p_enquiry uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  update public.ad_enquiries set status = p_status where id = p_enquiry;
end;
$$;

create or replace function public.ad_results()
returns table (ad_id uuid, views bigint, clicks bigint, reports bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_team() then raise exception 'Only the team can do this'; end if;
  return query
    select a.id, coalesce(sum(t.views), 0)::bigint, coalesce(sum(t.clicks), 0)::bigint,
           (select count(*) from public.ad_reports r where r.ad_id = a.id)
      from public.ads a left join public.ad_totals t on t.ad_id = a.id group by a.id;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'record_visit(text, text)', 'save_my_audience(text, text, text[], boolean)', 'delete_my_audience()',
    'preview_audience_report()', 'mod_publish_audience(boolean)', 'audience_overview()',
    'pick_ad(text, uuid)', 'count_ad(uuid, text, boolean)', 'report_ad(uuid)', 'mod_set_ads_on(boolean)',
    'mod_set_ad_space(uuid, boolean)', 'mod_create_ad(text, text, text, text, text, text[], uuid[], date, date)',
    'mod_set_ad_status(uuid, text)', 'mod_set_enquiry(uuid, text)', 'ad_results()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
revoke execute on function public.build_audience_report() from public, anon, authenticated;
revoke execute on function public.published_audience() from public;
revoke execute on function public.send_ad_enquiry(text, text, text, text, text) from public;
grant execute on function public.published_audience() to anon, authenticated;
grant execute on function public.send_ad_enquiry(text, text, text, text, text) to anon, authenticated;
