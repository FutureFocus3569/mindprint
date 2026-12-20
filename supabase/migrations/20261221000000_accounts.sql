-- Mindprint accounts: profiles, saved Mindprints and purchases (entitlements).
-- Every table is owner-only through row-level security.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 40),
  adult_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mindprints (
  user_id uuid primary key references auth.users (id) on delete cascade,
  answers jsonb not null,
  traits text[] not null default '{}',
  hidden_on_card text[] not null default '{}',
  headline text not null default '',
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  product text not null check (product in ('deep_report')),
  source text not null,
  external_id text unique,
  created_at timestamptz not null default now()
);
create index if not exists entitlements_user_id_idx on public.entitlements (user_id);

alter table public.profiles enable row level security;
alter table public.mindprints enable row level security;
alter table public.entitlements enable row level security;

create policy "Members read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Members update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- Members may only change their display name, never other columns.
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

create policy "Members read own Mindprint" on public.mindprints
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members save own Mindprint" on public.mindprints
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members update own Mindprint" on public.mindprints
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete own Mindprint" on public.mindprints
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Purchases are written only by the server (payment webhook); members can read their own.
create policy "Members read own purchases" on public.entitlements
  for select to authenticated using ((select auth.uid()) = user_id);

-- A profile row for every new account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
