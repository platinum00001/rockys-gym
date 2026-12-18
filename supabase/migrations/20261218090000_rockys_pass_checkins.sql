-- Day passes: same-day re-entry. used_at stays the first check-in;
-- check_in_count and last_used_at track every visit while the pass is valid.
-- Also move still-active day passes to the calendar-day rule: 11:59:59 PM
-- America/New_York on the day they were bought.

alter table public.rockys_day_passes
  add column if not exists check_in_count integer not null default 0,
  add column if not exists last_used_at timestamptz;

update public.rockys_day_passes
set check_in_count = 1,
    last_used_at = used_at
where used_at is not null
  and check_in_count = 0;

grant select (check_in_count, last_used_at) on table public.rockys_day_passes to authenticated;

update public.rockys_day_passes
set expires_at = (((purchased_at at time zone 'America/New_York')::date + time '23:59:59') at time zone 'America/New_York')
where pass_type = 'day'
  and expires_at > now();
