-- A signed-in member must not be able to read every pass that happens to
-- share their email. They can read a pass when it was attached to their
-- account (user_id), or when the email matches and the JWT says that email
-- is confirmed.

drop policy if exists rockys_day_passes_owner_read on public.rockys_day_passes;

create policy rockys_day_passes_owner_read
  on public.rockys_day_passes
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (
      buyer_email is not null
      and lower(buyer_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
      and (
        nullif((select auth.jwt() ->> 'email_confirmed_at'), '') is not null
        or lower(coalesce((select auth.jwt() ->> 'email_verified'), '')) in ('true', 't', '1')
        or lower(coalesce((select auth.jwt() -> 'user_metadata' ->> 'email_verified'), '')) in ('true', 't', '1')
      )
    )
  );
