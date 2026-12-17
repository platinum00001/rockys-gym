create table if not exists public.rockys_membership_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  phone text check (phone is null or char_length(phone) <= 40),
  plan text not null check (plan in ('boxing-adult','boxing-kids','monthly-access','key-tag')),
  source text check (source is null or char_length(source) <= 60),
  created_at timestamptz not null default now()
);
alter table public.rockys_membership_inquiries enable row level security;
revoke all on table public.rockys_membership_inquiries from anon, authenticated;
grant insert on table public.rockys_membership_inquiries to anon, authenticated;
drop policy if exists rockys_membership_inquiries_insert on public.rockys_membership_inquiries;
create policy rockys_membership_inquiries_insert on public.rockys_membership_inquiries for insert to anon, authenticated with check (true);
