-- Rocky's Gym: passes, events, and insert-only public forms.
-- The anon key can insert leads and read published events only.
-- It cannot list day passes. Staff writes go through Edge Functions
-- with the service role, after the shared password checks out.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Events. Public reads published rows. Writes are service-role only.
-- Past vs upcoming on the website is computed from the timestamps.
-- ---------------------------------------------------------------------------

create table public.rockys_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  all_day boolean not null default false,
  schedule_note text not null default '',
  location text not null default '',
  description text not null default '',
  price_note text not null default '',
  image_url text,
  rsvp_url text,
  recap text not null default '',
  recap_image_url text,
  status text not null default 'upcoming',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_title_len check (char_length(title) between 1 and 160),
  constraint events_status_chk check (status in ('upcoming', 'past')),
  constraint events_time_order check (ends_at is null or starts_at is null or ends_at >= starts_at),
  constraint events_text_len check (
    char_length(description) <= 8000
    and char_length(recap) <= 8000
    and char_length(location) <= 300
    and char_length(price_note) <= 160
    and char_length(schedule_note) <= 200
  )
);

create index rockys_events_public_starts_idx
  on public.rockys_events (starts_at asc nulls last)
  where published is true;

alter table public.rockys_events enable row level security;
alter table public.rockys_events force row level security;

revoke all on table public.rockys_events from public, anon, authenticated;
grant select (
  id, title, starts_at, ends_at, all_day, schedule_note, location,
  description, price_note, image_url, rsvp_url, recap, recap_image_url, published
) on table public.rockys_events to anon, authenticated;

create policy rockys_events_public_read
  on public.rockys_events
  for select
  to anon, authenticated
  using (published is true);

-- ---------------------------------------------------------------------------
-- Day passes. No policies for anon or authenticated: the public key cannot
-- select, insert, update, or delete. Edge Functions use the service role.
-- ---------------------------------------------------------------------------

create table public.rockys_day_passes (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  pass_type text not null,
  buyer_name text,
  buyer_email text,
  square_order_id text,
  square_payment_id text unique,
  amount_cents integer,
  status text not null default 'paid',
  purchased_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint day_passes_type_chk check (pass_type in ('day', 'week')),
  constraint day_passes_status_chk check (status in ('paid', 'redeemed', 'refunded')),
  constraint day_passes_token_len check (char_length(token) >= 32)
);

create index rockys_day_passes_order_idx on public.rockys_day_passes (square_order_id);

alter table public.rockys_day_passes enable row level security;
alter table public.rockys_day_passes force row level security;
revoke all on table public.rockys_day_passes from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Failed staff-password attempts. Service role only.
-- ---------------------------------------------------------------------------

create table public.rockys_staff_login_attempts (
  id uuid primary key default gen_random_uuid(),
  ip text not null default '',
  ok boolean not null default false,
  created_at timestamptz not null default now()
);

create index rockys_staff_login_attempts_ip_idx
  on public.rockys_staff_login_attempts (ip, created_at desc);

alter table public.rockys_staff_login_attempts enable row level security;
alter table public.rockys_staff_login_attempts force row level security;
revoke all on table public.rockys_staff_login_attempts from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gym settings (demo flag, salted hash of the staff password). Service role only.
-- The plain staff password is never stored here.
-- ---------------------------------------------------------------------------

create table public.rockys_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.rockys_settings enable row level security;
alter table public.rockys_settings force row level security;
revoke all on table public.rockys_settings from public, anon, authenticated;

insert into public.rockys_settings (key, value) values ('demo_mode', 'true')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Insert-only forms. Anon can insert a valid row and cannot read it back.
-- ---------------------------------------------------------------------------

create table public.rockys_newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text,
  source text,
  created_at timestamptz not null default now(),
  constraint newsletter_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' and char_length(email) <= 320),
  constraint newsletter_name_chk check (name is null or char_length(name) <= 200),
  constraint newsletter_source_chk check (source is null or char_length(source) <= 80)
);

create unique index rockys_newsletter_email_lower_idx on public.rockys_newsletter_signups (lower(email));

create table public.rockys_guest_pass_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  preferred_date date,
  note text,
  created_at timestamptz not null default now(),
  constraint guest_name_chk check (char_length(name) between 1 and 200),
  constraint guest_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint guest_phone_chk check (phone is null or char_length(phone) <= 40),
  constraint guest_note_chk check (note is null or char_length(note) <= 2000)
);

create table public.rockys_waivers (
  id uuid primary key default gen_random_uuid(),
  signer_name text not null,
  email text not null,
  phone text,
  emergency_contact text,
  emergency_phone text,
  waiver_version text not null,
  agreed boolean not null,
  signed_at timestamptz not null default now(),
  constraint waivers_agreed_chk check (agreed is true),
  constraint waivers_name_chk check (char_length(signer_name) between 1 and 200),
  constraint waivers_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint waivers_version_chk check (char_length(waiver_version) between 1 and 80),
  constraint waivers_phone_chk check (phone is null or char_length(phone) <= 40),
  constraint waivers_emergency_chk check (
    (emergency_contact is null or char_length(emergency_contact) <= 200)
    and (emergency_phone is null or char_length(emergency_phone) <= 40)
  )
);

create table public.rockys_event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.rockys_events (id) on delete set null,
  event_title text,
  name text not null,
  email text not null,
  guests integer not null default 1,
  note text,
  created_at timestamptz not null default now(),
  constraint rsvp_name_chk check (char_length(name) between 1 and 200),
  constraint rsvp_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint rsvp_guests_chk check (guests between 1 and 20),
  constraint rsvp_note_chk check (note is null or char_length(note) <= 2000),
  constraint rsvp_title_chk check (event_title is null or char_length(event_title) <= 160)
);

create table public.rockys_contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  created_at timestamptz not null default now(),
  constraint contact_name_chk check (char_length(name) between 1 and 200),
  constraint contact_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint contact_phone_chk check (phone is null or char_length(phone) <= 40),
  constraint contact_message_chk check (char_length(message) between 1 and 2000)
);

create table public.rockys_training_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  goal text not null,
  preferred_time text,
  created_at timestamptz not null default now(),
  constraint training_name_chk check (char_length(name) between 1 and 200),
  constraint training_email_chk check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint training_goal_chk check (char_length(goal) between 1 and 2000),
  constraint training_time_chk check (preferred_time is null or char_length(preferred_time) <= 200)
);

do $$
declare
  form_table text;
begin
  foreach form_table in array array[
    'rockys_newsletter_signups',
    'rockys_guest_pass_requests',
    'rockys_waivers',
    'rockys_event_rsvps',
    'rockys_contact_messages',
    'rockys_training_inquiries'
  ]
  loop
    execute format('alter table public.%I enable row level security', form_table);
    execute format('alter table public.%I force row level security', form_table);
    execute format('revoke all on table public.%I from public, anon, authenticated', form_table);
    execute format('grant insert on table public.%I to anon, authenticated', form_table);
    execute format(
      'create policy %I on public.%I for insert to anon, authenticated with check (true)',
      form_table || '_insert',
      form_table
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Event photos. Public read of the bucket. Uploads only via the service role.
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    insert into storage.buckets (id, name, public)
    values ('rockys-event-images', 'rockys-event-images', true)
    on conflict (id) do update set public = excluded.public;

    execute 'drop policy if exists rockys_event_images_public_read on storage.objects';
    execute $policy$
      create policy rockys_event_images_public_read
      on storage.objects
      for select
      to anon, authenticated
      using (bucket_id = 'rockys-event-images')
    $policy$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Seed from the December 2026 research brief. Same ids as data/events.json.
-- ---------------------------------------------------------------------------

insert into public.rockys_events (
  id, title, starts_at, ends_at, all_day, schedule_note, location,
  description, price_note, recap, status, published
) values
(
  '11111111-1111-4111-8111-111111111111',
  'Rumble on the Rez',
  '2026-07-11T14:00:00Z',
  '2026-07-11T22:00:00Z',
  false,
  '',
  'Mashpee Wampanoag tribal grounds',
  'Recovery awareness event with live boxing, a classic car show, food, and entertainment. Run with Stanley Dutra. Donation tickets were sold at the gym. A 2023 profile placed the annual event at the Mashpee Wampanoag tribal grounds. The 2026 post did not restate the street address.',
  '$10 donation',
  'Photos from the day were not in the research set. Staff can add a recap photo from the staff page.',
  'past',
  true
),
(
  '22222222-2222-4222-8222-222222222222',
  'Pat Johnson Masters Tournament',
  '2026-08-22T04:00:00Z',
  '2026-08-24T03:59:59Z',
  true,
  'Time of the bouts was not published.',
  'Atlantic City, NJ',
  'Thomas "Huck" Huckemeyer and the team were booked for the 5th Annual Pat Johnson Masters Tournament. The gym posted a Cash App fundraiser for the trip.',
  '',
  'Bout results from this tournament were not in the posts used for this site.',
  'past',
  true
),
(
  '33333333-3333-4333-8333-333333333333',
  'Huck fight in Brockton',
  '2026-08-30T04:00:00Z',
  '2026-08-31T03:59:59Z',
  true,
  'Time was not published.',
  'Brockton, MA',
  'The gym posted that Huck would fight in Brockton on this date. The opponent and the result were not in that post.',
  '',
  '',
  'past',
  true
),
(
  '44444444-4444-4444-8444-444444444444',
  'Huck wins another belt',
  '2026-09-19T04:00:00Z',
  '2026-09-20T03:59:59Z',
  true,
  '',
  '',
  'On September 19, 2026 the gym posted that Huck had won another belt. The show was not named.',
  '',
  'Another belt for Thomas "Huck" Huckemeyer of Falmouth. Add a photo from the staff page if you have one.',
  'past',
  true
),
(
  '55555555-5555-4555-8555-555555555555',
  'Meet and greet at the Cape Verdean Club',
  '2026-10-21T21:00:00Z',
  null,
  false,
  '',
  'Cape Verdean Club',
  'A community meet and greet with Jack Richardson that the gym promoted.',
  '',
  '',
  'past',
  true
),
(
  '66666666-6666-4666-8666-666666666666',
  'Randy Peters Powerlifting Meet',
  null,
  null,
  false,
  'Date not announced',
  'Rocky''s Gym & Fitness, East Falmouth',
  'A powerlifting competition and cookout weekend was planned in 2023 to raise money for local kids'' needs. Whether it still runs has not been confirmed.',
  '',
  '',
  'upcoming',
  true
),
(
  '77777777-7777-4777-8777-777777777777',
  'Summer youth camp',
  null,
  null,
  false,
  'Date not announced',
  'Rocky''s Gym & Fitness, East Falmouth',
  'The gym has run summer youth camps. The Green Bay Packers visited a camp once. Whether a camp is on the calendar now has not been confirmed.',
  '',
  '',
  'upcoming',
  true
),
(
  '88888888-8888-4888-8888-888888888888',
  'Rumble on the Rez — next summer',
  null,
  null,
  false,
  'Date not announced',
  'Mashpee Wampanoag tribal grounds',
  'The annual recovery awareness event. The next date has not been announced. The 2026 edition was Saturday, July 11.',
  'Donation tickets were $10 in 2026. The next price is not set.',
  '',
  'upcoming',
  true
);
