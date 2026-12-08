-- Optional member accounts. Each signed-in person can read and write only their own rows.
-- Staff reads the member list through the rockys-admin-members Edge Function (service role).

-- ---------------------------------------------------------------------------
-- Profile. Created from the dashboard after a clear consent checkbox.
-- ---------------------------------------------------------------------------

create table public.rockys_members (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text,
  goals text,
  heard_about text,
  marketing_opt_in boolean not null default false,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  last_login timestamptz,
  constraint rockys_members_name_len check (char_length(name) <= 200),
  constraint rockys_members_email_len check (char_length(email) <= 320),
  constraint rockys_members_phone_len check (phone is null or char_length(phone) <= 40),
  constraint rockys_members_goals_len check (goals is null or char_length(goals) <= 2000),
  constraint rockys_members_heard_len check (heard_about is null or char_length(heard_about) <= 200)
);

alter table public.rockys_members enable row level security;
alter table public.rockys_members force row level security;
revoke all on table public.rockys_members from public, anon, authenticated;
grant select, insert, update, delete on table public.rockys_members to authenticated;

create policy rockys_members_select
  on public.rockys_members
  for select
  to authenticated
  using (id = (select auth.uid()));

create policy rockys_members_insert
  on public.rockys_members
  for insert
  to authenticated
  with check (id = (select auth.uid()) and consent_at is not null);

create policy rockys_members_update
  on public.rockys_members
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy rockys_members_delete
  on public.rockys_members
  for delete
  to authenticated
  using (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Saved classes and events, member RSVPs, food, workouts, body weight.
-- ---------------------------------------------------------------------------

create table public.rockys_saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  item_key text not null,
  title text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  location text,
  created_at timestamptz not null default now(),
  constraint rockys_saved_kind_chk check (kind in ('class', 'event')),
  constraint rockys_saved_title_len check (char_length(title) between 1 and 160),
  constraint rockys_saved_key_len check (char_length(item_key) between 1 and 80),
  constraint rockys_saved_unique unique (user_id, kind, item_key)
);

create index rockys_saved_items_user_idx on public.rockys_saved_items (user_id, kind);

create table public.rockys_member_rsvps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid,
  event_title text not null,
  guests integer not null default 1,
  created_at timestamptz not null default now(),
  constraint rockys_member_rsvp_guests_chk check (guests between 1 and 20),
  constraint rockys_member_rsvp_title_len check (char_length(event_title) between 1 and 160),
  constraint rockys_member_rsvp_unique unique (user_id, event_id)
);

create index rockys_member_rsvps_user_idx on public.rockys_member_rsvps (user_id);

create table public.rockys_food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  eaten_on date not null default current_date,
  name text not null,
  calories integer not null,
  protein_g integer not null default 0,
  carbs_g integer not null default 0,
  fat_g integer not null default 0,
  created_at timestamptz not null default now(),
  constraint rockys_food_name_len check (char_length(name) between 1 and 160),
  constraint rockys_food_cal_chk check (calories between 0 and 8000),
  constraint rockys_food_macro_chk check (
    protein_g between 0 and 500
    and carbs_g between 0 and 800
    and fat_g between 0 and 400
  )
);

create index rockys_food_logs_user_idx on public.rockys_food_logs (user_id, eaten_on desc);

create table public.rockys_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trained_on date not null default current_date,
  exercise text not null,
  sets integer not null,
  reps integer not null,
  weight_lb numeric(6, 2) not null default 0,
  created_at timestamptz not null default now(),
  constraint rockys_workout_name_len check (char_length(exercise) between 1 and 120),
  constraint rockys_workout_sets_chk check (sets between 1 and 50 and reps between 1 and 200),
  constraint rockys_workout_weight_chk check (weight_lb >= 0 and weight_lb <= 2000)
);

create index rockys_workouts_user_idx on public.rockys_workouts (user_id, exercise, weight_lb desc);

create table public.rockys_body_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_on date not null default current_date,
  weight_lb numeric(6, 2) not null,
  created_at timestamptz not null default now(),
  constraint rockys_body_weight_chk check (weight_lb between 50 and 700),
  constraint rockys_body_unique unique (user_id, measured_on)
);

create index rockys_body_stats_user_idx on public.rockys_body_stats (user_id, measured_on);

do $$
declare
  member_table text;
begin
  foreach member_table in array array[
    'rockys_saved_items',
    'rockys_member_rsvps',
    'rockys_food_logs',
    'rockys_workouts',
    'rockys_body_stats'
  ]
  loop
    execute format('alter table public.%I enable row level security', member_table);
    execute format('alter table public.%I force row level security', member_table);
    execute format('revoke all on table public.%I from public, anon, authenticated', member_table);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', member_table);
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))',
      member_table || '_select', member_table
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))',
      member_table || '_insert', member_table
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      member_table || '_update', member_table
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))',
      member_table || '_delete', member_table
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- A member can read their own day passes (QR and check-in history).
-- The anon key still cannot list passes.
-- ---------------------------------------------------------------------------

alter table public.rockys_day_passes
  add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists rockys_day_passes_user_idx
  on public.rockys_day_passes (user_id);

grant select (
  id, token, pass_type, buyer_name, purchased_at, expires_at, used_at, status
) on table public.rockys_day_passes to authenticated;

create policy rockys_day_passes_owner_read
  on public.rockys_day_passes
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (
      buyer_email is not null
      and lower(buyer_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    )
  );
