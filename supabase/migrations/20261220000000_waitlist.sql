-- Mindprint waitlists: the Deep Report, the founding circle and "Find my people".
-- Emails and any shared traits are private. Row level security is on with no
-- policies, so the public (anon) key can neither read nor write this table.
-- Only the website's server, using the secret key, can add rows.

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check (position('@' in email) > 1 and char_length(email) <= 254),
  list text not null check (list in ('report', 'circle', 'find_my_people')),
  -- "Find my people" only: how they'd like to connect, and what they chose to share.
  connection_style text check (connection_style in ('pen_pal', 'chat', 'either')),
  shared_traits text[] not null default '{}',
  interests text check (char_length(interests) <= 500),
  consent_text text not null,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (email, list)
);

alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

comment on table public.waitlist is
  'Opt-in waitlists. Private: server-only access. Delete a row on request to unsubscribe.';
