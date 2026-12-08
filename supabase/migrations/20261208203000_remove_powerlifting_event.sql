-- Drop the Randy Peters powerlifting row. It is not a current gym event.
-- Also refresh the seeded copy so public pages do not read like unfinished notes.
-- Safe to run after 20261208190000_init.sql. Deletes zero rows on a fresh database
-- that never inserted this id.

delete from public.rockys_events
where id = '66666666-6666-4666-8666-666666666666'
   or title = 'Randy Peters Powerlifting Meet';

update public.rockys_events
set
  description = 'Recovery awareness event with live boxing, a classic car show, food, and entertainment. Run with Stanley Dutra at the Mashpee Wampanoag tribal grounds. Donation tickets were sold at the gym.',
  recap = 'A day of live boxing, classic cars, food, and entertainment for recovery awareness.',
  updated_at = now()
where id = '11111111-1111-4111-8111-111111111111';

update public.rockys_events
set
  schedule_note = '',
  description = 'Thomas "Huck" Huckemeyer and the team went to the 5th Annual Pat Johnson Masters Tournament. The gym raised money for the trip.',
  recap = 'Team trip to Atlantic City for the Pat Johnson Masters Tournament.',
  updated_at = now()
where id = '22222222-2222-4222-8222-222222222222';

update public.rockys_events
set
  schedule_note = '',
  description = 'Huck fought in Brockton.',
  updated_at = now()
where id = '33333333-3333-4333-8333-333333333333';

update public.rockys_events
set
  description = 'Huck won another belt.',
  recap = 'Another belt for Thomas "Huck" Huckemeyer of Falmouth.',
  updated_at = now()
where id = '44444444-4444-4444-8444-444444444444';

update public.rockys_events
set
  schedule_note = 'Each summer',
  description = 'Summer youth camp at the gym. The Green Bay Packers visited a camp once.',
  updated_at = now()
where id = '77777777-7777-4777-8777-777777777777';

update public.rockys_events
set
  schedule_note = 'Each summer',
  description = 'The annual recovery awareness event. The 2026 edition was Saturday, July 11.',
  price_note = '$10 donation',
  updated_at = now()
where id = '88888888-8888-4888-8888-888888888888';
