# Rocky's Gym & Fitness

Static site for Rocky's Gym & Fitness and Rocky's Boxing Club, 610 East Falmouth Highway, East Falmouth, MA. Respect All, Fear None.

Open it locally:

```bash
python3 -m http.server 8765
```

Then visit `http://127.0.0.1:8765/`.

Prices, hours, classes, reviews, and the FAQ are in `data/content.js`. Events are posted by staff after Supabase is connected. Until then the Events page uses `data/events.json`.

Square links, the Supabase URL, and the anon key are in `config.js`. The shared staff password is not in the repo. See `SETUP.md` for migrations, Edge Functions, the password, Square webhooks, and GitHub Pages.
