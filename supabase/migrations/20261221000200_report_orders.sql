-- Deep Report orders. Created by the server when a payment succeeds (or by the team for tests).
-- The buyer answers the follow-up questions; a draft is built from the approved wording;
-- the team reads it and taps Approve and send.

create table if not exists public.report_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'awaiting_answers'
    check (status in ('awaiting_answers', 'needs_review', 'sent', 'refunded')),
  name text check (char_length(name) <= 40),
  country text check (char_length(country) <= 60),
  answers jsonb,
  prompts jsonb not null default '{}' check (pg_column_size(prompts) < 20000),
  guide_sections text[],
  personal_note text,
  flags jsonb not null default '[]',
  source text not null default 'test',
  external_id text unique,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null
);
create index if not exists report_orders_user_id_idx on public.report_orders (user_id);
create index if not exists report_orders_status_idx on public.report_orders (status);
alter table public.report_orders enable row level security;

create policy "Buyers read own orders" on public.report_orders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Team reads all orders" on public.report_orders
  for select to authenticated using ((select public.is_team()));
create policy "Team updates orders" on public.report_orders
  for update to authenticated using ((select public.is_team())) with check ((select public.is_team()));
create policy "Team creates test orders" on public.report_orders
  for insert to authenticated with check ((select public.is_team()) and source = 'test');

-- Buyers submit their answers through this function only, and only once.
create or replace function public.submit_report_answers(
  order_id uuid, p_name text, p_country text, p_prompts jsonb, p_guide_sections text[]
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved jsonb;
begin
  select m.answers into saved from public.mindprints m where m.user_id = (select auth.uid());
  if saved is null then
    raise exception 'Please save your Mindprint to your account first';
  end if;
  update public.report_orders o
     set name = left(trim(p_name), 40),
         country = left(trim(p_country), 60),
         prompts = coalesce(p_prompts, '{}'::jsonb),
         guide_sections = p_guide_sections,
         answers = saved,
         status = 'needs_review',
         submitted_at = now()
   where o.id = order_id
     and o.user_id = (select auth.uid())
     and o.status = 'awaiting_answers';
  if not found then
    raise exception 'This report can''t be changed now';
  end if;
end;
$$;
revoke execute on function public.submit_report_answers(uuid, text, text, jsonb, text[]) from public, anon;
grant execute on function public.submit_report_answers(uuid, text, text, jsonb, text[]) to authenticated;

-- The report exactly as the team approved it.
alter table public.report_orders add column if not exists report_html text;
