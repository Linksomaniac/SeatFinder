# SeatFinder

Watches an AMC showtime's seat map and emails you the moment your seat criteria is
met — any seat, a specific seat (e.g. `F12`), or any seat of a given type (e.g.
"recliner"). Free to run: Vercel (web app) + Supabase (database) + GitHub Actions
(the poller, on a cron schedule) + SendGrid (email).

## How it works

- `apps/web` — the public signup page. A visitor pastes the AMC seat-picker URL for
  the exact showtime they care about, picks their criteria, and enters their email.
- `poller` — a script that runs on a schedule (every ~10 minutes via GitHub Actions),
  loads the live AMC seat map for every showtime someone is watching, and emails
  anyone whose criteria just became true. It then stops watching that subscription
  (one alert per signup — seats move fast, so re-checking is on the user).
- `supabase/schema.sql` — the one Postgres table (`subscriptions`) both the web app
  and the poller read/write.

## One-time setup

You need three free accounts. None of this can be done on your behalf — an agent
can't sign up for services or click through OAuth consent screens for you.

### 1. Supabase (database)

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. In the SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. From Project Settings → API, grab the **Project URL** and the **service_role**
   key (not the anon key — the poller and API routes need the service role to
   bypass RLS).

### 2. SendGrid (email)

1. Create a free account at [sendgrid.com](https://sendgrid.com) (100 emails/day
   forever free).
2. Under Settings → Sender Authentication, do a **Single Sender Verification** for
   the email address you want alerts to come from (your own email is fine — no
   custom domain needed).
3. Create an API key under Settings → API Keys with "Mail Send" permission.

### 3. Vercel (hosting the web app)

1. Push this repo to GitHub.
2. Import it into [vercel.com](https://vercel.com), setting the project **Root
   Directory** to `apps/web`.
3. Add these environment variables in the Vercel project settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `SENDGRID_API_KEY`
   - `SENDGRID_FROM_EMAIL` (the address you verified in step 2)
   - `PUBLIC_BASE_URL` — your Vercel deployment URL (e.g. `https://seatfinder.vercel.app`)
4. Deploy.

### 4. GitHub Actions (the poller)

In the GitHub repo, add these under Settings → Secrets and variables → Actions:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `SENDGRID_API_KEY`
- `SENDGRID_FROM_EMAIL`
- `PUBLIC_BASE_URL` (same values as step 3)

The workflow at [`.github/workflows/poll.yml`](.github/workflows/poll.yml) runs
every 10 minutes automatically. **This repo should be public** — GitHub Actions
minutes are unlimited on public repos, and at a 10-minute cadence with a headless
browser launch each run, a private repo's free 2,000 min/month would be tight.

You can trigger a run manually from the Actions tab (`workflow_dispatch`) to test
before waiting for the schedule.

## Local development

```bash
npm install
cp poller/.env.example poller/.env
cp apps/web/.env.example apps/web/.env.local
# fill in real values in both .env files

npm run dev              # runs the web app at localhost:3000
npm run poll -w poller   # runs one poll cycle against real subscriptions
npm run smoke -w poller -- <showtime_id>   # scrape a single showtime, no DB/email needed
```

## The one real technical risk

AMC's seat picker is a page built for human buyers, not an API for third parties —
there's no official way to read live per-seat availability (AMC's real Seating API
is gated behind a restricted, contractual ecommerce tier). The poller works by
loading the same page a buyer sees and reading the rendered seat map. GitHub
Actions' shared IP ranges are sometimes fingerprinted/blocked by anti-bot systems;
if that starts happening (the poller logs `scrape looked blocked/failed` for a
showtime and skips it that round), the fix is to run the poller somewhere with a
less-flagged IP — a small VPS, or your own machine on a cron job — instead of
GitHub Actions.
