-- The Mindprint team (who can approve Deep Report passages and reports),
-- and Courtney's read-through of the passage library.

alter table public.profiles
  add column if not exists role text not null default 'member' check (role in ('member', 'team'));

create or replace function public.is_team()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'team');
$$;
revoke execute on function public.is_team() from public, anon;
grant execute on function public.is_team() to authenticated;

-- One row per passage the team has read. 'content' holds an edited version, or null to use the original wording.
create table if not exists public.passage_reviews (
  key text primary key,
  content jsonb,
  approved boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.passage_reviews enable row level security;

create policy "Team reads passage reviews" on public.passage_reviews
  for select to authenticated using ((select public.is_team()));
create policy "Team adds passage reviews" on public.passage_reviews
  for insert to authenticated with check ((select public.is_team()));
create policy "Team updates passage reviews" on public.passage_reviews
  for update to authenticated using ((select public.is_team())) with check ((select public.is_team()));
