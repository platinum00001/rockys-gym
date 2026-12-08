# Set up Rocky's Gym & Fitness site

The site is static HTML, CSS, and JavaScript at the repository root. GitHub Pages serves it. Supabase holds passes, events, and form submissions. Square takes card payments. Nothing secret belongs in `config.js`.

## Live deployment (December 8, 2026)

- Supabase project: shared `james-sites` (ref `oiousqgzqcjanikglkxl`, https://oiousqgzqcjanikglkxl.supabase.co).
  Because that project also hosts James's other sites, every gym object is prefixed:
  tables `public.rockys_*`, bucket `rockys-event-images`, Edge Functions `rockys-admin-events`,
  `rockys-verify-pass`, `rockys-create-demo-pass`, `rockys-square-webhook`, and env secrets `ROCKYS_*`.
- Staff password: when the `ROCKYS_STAFF_PASSWORD` secret is not set, the functions check a salted
  SHA-256 hash stored in `public.rockys_settings` (keys `staff_password_salt`, `staff_password_sha256`;
  service role only). To change the password, compute `sha256(salt + ":" + newPassword)` as hex and update
  that row, or set the `ROCKYS_STAFF_PASSWORD` secret (it wins when it is 12+ characters). Either change logs out old sessions.
- Demo mode: `rockys_settings.demo_mode = 'true'` (or the `ROCKYS_DEMO_MODE` secret). Set it to `false` and
  `demoMode: false` in `config.js` before real launch.
- Functions are deployed as single bundled files (`deno bundle --external 'npm:*'`) because the deploy tool takes few files.

## 1. Edit the public facts

| What | Where |
|---|---|
| Prices, hours, classes, reviews, trainers, FAQ, waiver text | `data/content.js` |
| Backup event list (used only if Supabase is down) | `data/events.json` |
| Supabase URL, anon key, Square links, demo switch, pass expiry rule | `config.js` |
| Live events | Staff login on the site, after the steps below |

Do not put the staff password, the Square webhook signature key, or the Supabase service role key in `config.js` or any other file that GitHub Pages will publish.

## 2. Apply the database

In the Supabase dashboard, open the SQL editor and run `supabase/migrations/20261208190000_init.sql`.

Or, with the CLI, from this folder:

```bash
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

That file creates:

- `rockys_events` — public can read rows with `published = true` only
- `rockys_day_passes` — no anon access at all (row level security, and the grants are revoked)
- `rockys_newsletter_signups`, `rockys_guest_pass_requests`, `rockys_waivers`, `rockys_event_rsvps`, `rockys_contact_messages`, `rockys_training_inquiries` — anon can insert one row and cannot read the table
- `rockys_staff_login_attempts` — service role only
- Storage bucket `rockys-event-images` — public read, no public upload

The migration also seeds the events from the December 2026 research brief. Those same rows are in `data/events.json`.

## 3. Deploy the Edge Functions

```bash
supabase functions deploy rockys-square-webhook --no-verify-jwt
supabase functions deploy rockys-verify-pass --no-verify-jwt
supabase functions deploy rockys-create-demo-pass --no-verify-jwt
supabase functions deploy rockys-admin-events --no-verify-jwt
```

`supabase/config.toml` already sets `verify_jwt = false` for these four. They check a Square signature, a pass token, the demo flag, or the staff password themselves. The `--no-verify-jwt` flag matches that file. Do not turn JWT verification on for the webhook: Square does not send a Supabase token.

`SUPABASE_URL` and the service role key are injected into hosted functions. Do not copy the service role key into the website.

### Secrets

```bash
supabase secrets set \
  ROCKYS_STAFF_PASSWORD="choose-a-long-shared-password" \
  ROCKYS_SQUARE_WEBHOOK_SIGNATURE_KEY="from the Square webhook subscription" \
  ROCKYS_SQUARE_WEBHOOK_NOTIFICATION_URL="https://YOUR_PROJECT.supabase.co/functions/v1/rockys-square-webhook" \
  ROCKYS_PASS_EXPIRY_RULE="24h" \
  ROCKYS_BUSINESS_TIMEZONE="America/New_York" \
  ROCKYS_CLOSE_MON_FRI="21:00" \
  ROCKYS_CLOSE_SAT="19:00" \
  ROCKYS_CLOSE_SUN="18:00" \
  ROCKYS_DAY_PASS_CENTS="1500" \
  ROCKYS_WEEK_PASS_CENTS="3000" \
  ROCKYS_DEMO_MODE="true"
```

`ROCKYS_STAFF_PASSWORD` must be at least 12 characters. It is the one password for the events admin and the day-pass scanner. There are no staff email accounts.

To change it later, run `supabase secrets set ROCKYS_STAFF_PASSWORD="the-new-password"`. Old sessions stop working immediately, because the session token is signed with that password. Tell the desk the new password. It never goes in the git repo.

For a local function server, copy `supabase/functions/.env.example` to `supabase/functions/.env` and fill the same names. That file is gitignored.

### Pass expiry

`ROCKYS_PASS_EXPIRY_RULE` must match `passExpiryRule` in `config.js`.

- `24h` — a day pass expires 24 hours after purchase. This is the default.
- `end_of_business_day` — a day pass expires at closing time that day. If it is bought after close, it expires at the next closing time.

Week passes always last 7 days. Closing times above match the Facebook hours in `data/content.js` (weekdays 9:00 PM, Saturday 7:00 PM, Sunday 6:00 PM). If Rocky confirms different weekend hours, change the hours file and these three `CLOSE_` secrets together.

`ROCKYS_DAY_PASS_CENTS` and `ROCKYS_WEEK_PASS_CENTS` must match the Square charge. The webhook creates a pass only when the payment is completed, in USD, and the amount matches one of those numbers (or the Square note contains the word `day` or `week`). Any other Square payment is acknowledged and ignored, so membership dues do not mint a day pass.

## 4. Staff login and posting an event

1. Put the real Supabase URL and anon (or publishable) key in `config.js`.
2. Deploy `rockys-admin-events` and set `ROCKYS_STAFF_PASSWORD`.
3. Open the site, scroll to the footer, and choose **Staff login**. The direct page is `staff/admin.html`.
4. Type the shared password. The browser keeps a signed session for 8 hours. It does not keep the password.
5. Add an event: title, date and time (Eastern), or all day, or "date not announced", plus location, description, price or donation, ticket link, cover photo, and a written photo recap. Leave **Publish on the website** checked.
6. Save. The public Events page reads published rows from Supabase. After the end time, the event moves to the Past tab on its own. Upload a recap photo on the past event if you have one.
7. Edit or delete from the list under the form. Delete also removes that event's photos from storage.
8. **Scan a day pass** on the same page uses the same password. Eight wrong passwords from one network inside 15 minutes get a short lockout.

There is no separate staff user to create in Supabase Auth.

## 5. Square payment links and the webhook

Rocky's Square account is not connected yet. Until it is, leave every `squareLinks` value in `config.js` as `""`. With `demoMode: true`, the membership page can still issue a demo QR pass.

When the Square account exists:

1. Create a payment link for each product (day pass, week pass, monthly, boxing, key tag).
2. Paste each URL into `squareLinks` in `config.js`.
3. Set the day-pass link's price to the same cents as `ROCKYS_DAY_PASS_CENTS` (1500 is $15). Set the week pass to `ROCKYS_WEEK_PASS_CENTS` (3000 is $30).
4. In the Square Developer dashboard, subscribe the webhook to `payment.updated` and `payment.created`.
5. Notification URL: `https://YOUR_PROJECT.supabase.co/functions/v1/rockys-square-webhook`
6. Copy that subscription's signature key into `ROCKYS_SQUARE_WEBHOOK_SIGNATURE_KEY`.
7. Set `ROCKYS_SQUARE_WEBHOOK_NOTIFICATION_URL` to the exact notification URL, including `https://`. Square signs `notification URL + raw body`. A trailing slash mismatch will reject every payment.
8. On the payment link, set the redirect after payment to `https://YOUR_DOMAIN/pass.html`. Square may append `orderId`. The pass page polls until the webhook has stored the pass, then shows the QR code.

The QR code encodes `https://YOUR_DOMAIN/staff/verify.html?t=...`. `siteUrl` in `config.js` must be the public origin visitors use, or the codes printed at home will point at the wrong host. Local testing uses the current localhost origin instead.

Set `demoMode` to `false` in `config.js` and `ROCKYS_DEMO_MODE` to `false` before launch so strangers cannot mint free passes.

## 6. GitHub Pages

The site is meant to be served from the `main` branch, root folder.

1. On GitHub: Settings → Pages → Build and deployment → Deploy from branch.
2. Branch: `main`. Folder: `/ (root)`.
3. `.nojekyll` is already in the root so Pages will not drop files that start with an underscore.
4. The default URL for this repository is `https://platinum00001.github.io/rockys-gym/`.
5. If you attach a custom domain, change `siteUrl` in `config.js`, the canonical links in each HTML file, and `sitemap.xml`. Then set the Square redirect to that domain.

Links in the HTML are relative, so the site also works in a project subpath.

## 7. Try it on your own machine

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/`.

- Memberships → Create a demo pass. You should get a QR code and a countdown. No card is charged.
- Open the staff link under the code, or scan it. With Supabase still on the placeholder, the scanner is in demo mode and can see only passes in that same browser. Check in. The next look should say **ALREADY USED**.
- Events shows the backup list, with a note that Supabase is not connected. Upcoming and Past are split by date.

After Supabase is connected, create the demo pass again. It is stored in `rockys_day_passes` only while `ROCKYS_DEMO_MODE=true`. The scanner then requires the shared password, and check-in sets `used_at`.

## 8. Placeholders that still need Rocky

Prices in `data/content.js` are marked when the sources disagree or come from the unpublished 2025 draft. In particular:

- Day pass is shown as **$15** (2025 draft). A 2023 interview said **$10**.
- Week $30, monthly $40, auto-pay $30, discounted $28, boxing $70 / $55 / $35 access, key tag $5.
- "Boxing monthly access" at $35 was posted without a definition.
- Weekend hours on the site follow Facebook (Saturday 6:00 AM – 7:00 PM, Sunday 6:00 AM – 6:00 PM). Some directories say 7:00 AM – 7:00 PM both days.
- Holiday hours are "half days." The clock times were not published.
- Boxing and Muay Thai are Monday / Wednesday / Friday. Start times were not published. SIZZLE is Tuesday and Thursday at 7:00 PM, 18+, with Kelsey.
- Trainer bios, last names for Evan, Bobby, and Kelsey, and their photos.
- Waiver text. The page is an obvious placeholder. Replace `waiver` in `data/content.js` and change `waiver.version` when you do.
- Whether the summer youth camp dates for next year are set.
- The next Rumble on the Rez date.
- Email `rockquality@comcast.net` and whether `(508) 540-0018` is dead.
- A logo file. The header mark is a temporary letter R, not the shirt art.
- Google review URL (`googleReviewUrl`). Instagram and TikTok were not found; leave those blank until accounts exist.
- Square account and payment links.
- Permission to publish more photos. The kids-with-shirts photo and the group photo under the awning (a child is in it) were left out on purpose. The in-gym U-Haul QR code was left out so the website does not start a truck rental.

Someone already started an unpublished Wix draft at `raechelsmemmoments.wixstudio.com/rockysgym` (© 2025 Raechel's Memorable Moments). Tell James. The template filler from that draft (fake trainers, "weekly magazine," the $12.99 plan) is not on this site.

## 9. What the anon key must not be able to do

After the migration, these checks should fail with the anon key and succeed only through the functions:

- `GET /rest/v1/rockys_day_passes` — permission denied or zero rows, never a list of passes
- `GET /rest/v1/rockys_newsletter_signups` — no rows
- `GET /rest/v1/rockys_events?published=eq.false` — no unpublished events
- `POST /rest/v1/rockys_events` — rejected

`POST /rest/v1/rockys_newsletter_signups` with an email should succeed.

Also apply these migrations, in order:

- `supabase/migrations/20261208203000_remove_powerlifting_event.sql`
- `supabase/migrations/20261208210000_rockys_members.sql`
- `supabase/migrations/20261208220000_rockys_macro_plans.sql`
- `supabase/migrations/20261208221000_rockys_day_pass_read.sql`

The last one replaces the day-pass read rule. A member sees a pass when `user_id` is their account (set when they create or buy a pass while signed in), or when the pass email matches their account email and Supabase Auth has confirmed that email (`auth.users.email_confirmed_at`, read through the `rockys_auth_confirmed_email()` helper). `user_metadata` is not trusted, because members can edit it. An unconfirmed email match no longer lists someone else's pass. The powerlifting delete is safe to run more than once: it deletes that row if it is still there, and the copy updates only touch the seeded ids.

## 10. Optional member accounts

My Rocky's (`account.html`) is optional. The public pages work with nobody signed in. The calorie calculator and boxing round timer on that page also work signed out; logs are stored only after sign-in.

Apply `20261208210000_rockys_members.sql`, then deploy:

```bash
supabase functions deploy rockys-admin-members --no-verify-jwt
supabase functions deploy rockys-create-demo-pass --no-verify-jwt
supabase functions deploy rockys-square-webhook --no-verify-jwt
```

In the Supabase dashboard for the shared james-sites project (`oiousqgzqcjanikglkxl`):

1. Authentication → URL configuration.
2. Site URL: `https://platinum00001.github.io/rockys-gym/`
3. Add these redirect URLs:
   - `https://platinum00001.github.io/rockys-gym/`
   - `https://platinum00001.github.io/rockys-gym/account.html`
   - `http://127.0.0.1:8765/account.html` (local testing)

### Google

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID → Web application.
2. Authorized JavaScript origins: `https://platinum00001.github.io`
3. Authorized redirect URI (this is Supabase, not the gym site): `https://oiousqgzqcjanikglkxl.supabase.co/auth/v1/callback`
4. Copy the client ID and secret into Supabase → Authentication → Sign In / Providers → Google, and enable the provider.
5. On the OAuth consent screen, add the scope for email and the app name Rocky's Gym.

### Facebook

1. developers.facebook.com → Create App → Consumer, or use an existing app.
2. Add the Facebook Login product.
3. Facebook Login → Settings → Valid OAuth Redirect URIs: `https://oiousqgzqcjanikglkxl.supabase.co/auth/v1/callback`
4. Settings → Basic: App Domains `platinum00001.github.io`. Site URL `https://platinum00001.github.io/rockys-gym/`
5. Copy the App ID and App Secret into Supabase → Authentication → Sign In / Providers → Facebook, and enable it.
6. The app must be Live (or the tester Facebook accounts must be listed) before visitors can use the button.

### Email magic link

1. Supabase → Authentication → Sign In / Providers → Email → enable Email.
2. Confirm the email template's link uses the Site URL above. The site sends people back to `https://platinum00001.github.io/rockys-gym/account.html`.

Until those providers are enabled, the buttons are on the page and show the error Supabase returns. They do not block the rest of the site.

Staff open `staff/members.html` with the same shared password, then download a CSV of names, emails, phones, goals, how they heard about the gym, and the news opt-in.
