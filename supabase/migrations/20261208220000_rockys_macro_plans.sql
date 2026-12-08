-- Saved bodybuilding calculator inputs. One row per member.

create table public.rockys_macro_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sex text not null default 'male',
  age integer not null,
  weight_lb numeric(6, 1) not null,
  height_in numeric(4, 1) not null,
  activity numeric(4, 3) not null,
  goal text not null,
  protein_per_lb numeric(3, 2) not null default 1,
  carb_percent integer not null default 60,
  meals integer not null default 4,
  training_days integer not null default 4,
  updated_at timestamptz not null default now(),
  constraint rockys_macro_sex_chk check (sex in ('male', 'female')),
  constraint rockys_macro_age_chk check (age between 14 and 90),
  constraint rockys_macro_weight_chk check (weight_lb between 80 and 500),
  constraint rockys_macro_height_chk check (height_in between 48 and 90),
  constraint rockys_macro_activity_chk check (activity between 1.1 and 2.2),
  constraint rockys_macro_goal_chk check (goal in ('maintain', 'lean-bulk', 'bulk', 'cut', 'shred')),
  constraint rockys_macro_protein_chk check (protein_per_lb between 0.6 and 1.6),
  constraint rockys_macro_carb_chk check (carb_percent between 20 and 80),
  constraint rockys_macro_meals_chk check (meals between 3 and 6),
  constraint rockys_macro_days_chk check (training_days between 1 and 6)
);

alter table public.rockys_macro_plans enable row level security;
alter table public.rockys_macro_plans force row level security;
revoke all on table public.rockys_macro_plans from public, anon, authenticated;
grant select, insert, update, delete on table public.rockys_macro_plans to authenticated;

create policy rockys_macro_plans_select
  on public.rockys_macro_plans for select to authenticated
  using (user_id = (select auth.uid()));

create policy rockys_macro_plans_insert
  on public.rockys_macro_plans for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy rockys_macro_plans_update
  on public.rockys_macro_plans for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy rockys_macro_plans_delete
  on public.rockys_macro_plans for delete to authenticated
  using (user_id = (select auth.uid()));
