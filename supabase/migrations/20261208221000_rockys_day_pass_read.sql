-- A signed-in member must not be able to read every pass that happens to
-- share their email. They can read a pass when it was attached to their
-- account (user_id), or when the email matches their account email AND
-- Supabase Auth has confirmed that email (auth.users.email_confirmed_at).
-- user_metadata is NOT trusted: members can edit it themselves.

create or replace function public.rockys_auth_confirmed_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid()
    and u.email is not null
    and u.email_confirmed_at is not null
$$;

revoke all on function public.rockys_auth_confirmed_email() from public, anon;
grant execute on function public.rockys_auth_confirmed_email() to authenticated;

drop policy if exists rockys_day_passes_owner_read on public.rockys_day_passes;

create policy rockys_day_passes_owner_read
  on public.rockys_day_passes
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (
      buyer_email is not null
      and lower(buyer_email) = (select public.rockys_auth_confirmed_email())
    )
  );
