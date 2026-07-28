# SeatFinder

Watches an AMC showtime's seat map and emails and/or texts you the moment your seat
criteria is met — any seat, a specific seat (e.g. `F12`), or any seat of a given
type (e.g. "recliner"). Runs on: Vercel (web app) + Supabase (database) + GitHub
Actions (the poller, on a cron schedule) + SendGrid (email, free) + Twilio (SMS,
~$1/mo number + ~$0.0079/text).

## How it works

- `apps/web` — the public signup page. A visitor pastes the AMC seat-picker URL for
  the exact showtime they care about, picks their criteria, enters their email, and
  optionally opts into text alerts with a phone number.
- `poller` — a script that runs on a schedule (every ~10 minutes via GitHub Actions),
  loads the live AMC seat map for every showtime someone is watching, and
  emails/texts anyone whose criteria just became true, per their chosen channel(s).
  It then stops watching that subscription (one alert per signup — seats move fast,
  so re-checking is on the user).
- `supabase/schema.sql` — the one Postgres table (`subscriptions`) both the web app
  and the poller read/write.

## One-time setup

You need four free-to-start accounts. None of this can be done on your behalf — an
agent can't sign up for services, click through OAuth consent screens, or complete
carrier registrations for you.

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

### 3. Twilio (SMS — optional, only needed if you want text alerts)

1. Create an account at [twilio.com](https://twilio.com) and buy a phone number
   with SMS capability (~$1/mo).
2. Grab your **Account SID** and **Auth Token** from the Twilio Console dashboard.
3. Register for **A2P 10DLC** (Console → Messaging → Regulatory Compliance) —
   required by US carriers before your texts will reliably deliver to real phones.
   This means submitting basic business/use-case info and takes 1-3+ business days
   for approval; unregistered traffic gets throttled or blocked. Until it's
   approved, a trial account can still send, but only to phone numbers you've
   manually verified in the Twilio console, and messages are prefixed "Sent from
   your Twilio trial account."
4. Note your phone number in E.164 format (e.g. `+15551234567`) — that's
   `TWILIO_FROM_NUMBER`.

If you'd rather skip SMS for now, leave the Twilio env vars unset everywhere below
— the app works fine email-only; subscribers just won't see a working "Text
message" option (any signup that tries to use it will fail with a clear error
rather than silently dropping the alert).

### 4. Vercel (hosting the web app)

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

(Twilio credentials aren't needed here — the web app only ever sends the email
confirmation; the poller is what actually sends SMS alerts.)

### 5. GitHub Actions (the poller)

In the GitHub repo, add these under Settings → Secrets and variables → Actions →
**Secrets** tab (not Variables) → "New repository secret":

- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `SENDGRID_API_KEY`
- `SENDGRID_FROM_EMAIL`
- `PUBLIC_BASE_URL` (same values as step 4)
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_NUMBER`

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
