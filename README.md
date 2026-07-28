# SeatFinder

Watches an AMC showtime's seat map and emails and/or texts you the moment your seat
criteria is met — any seat, a specific seat (e.g. `F12`), or any seat of a given
type (e.g. "recliner"). Runs on: Vercel (web app) + Supabase (database) + Fly.io
(the poller, polling roughly every 90 seconds) + SendGrid (email, free) + Twilio
(SMS, ~$1/mo number + ~$0.0079/text).

## How it works

- `apps/web` — the public signup page. A visitor pastes the AMC seat-picker URL for
  the exact showtime they care about, picks their criteria, enters their email, and
  optionally opts into text alerts with a phone number.
- `poller` — a script that loops roughly every 90 seconds (as a container on Fly.io
  — see [`poller/Dockerfile`](poller/Dockerfile)), loads the live AMC seat map for
  every showtime someone is watching, and emails/texts anyone whose criteria just
  became true, per their chosen channel(s). It then stops watching that subscription
  (one alert per signup — seats move fast, so re-checking is on the user). GitHub
  Actions can't poll faster than every 5 minutes (a platform-level floor on their
  scheduler), which is why the poller moved to Fly.io; `.github/workflows/poll.yml`
  is kept around as a manual-trigger-only fallback. Note: even 90s triggered AMC
  rate-limiting/blocking in testing after sustained use — see the risk section below
  before assuming this cadence is stable long-term.
- `supabase/schema.sql` — the one Postgres table (`subscriptions`) both the web app
  and the poller read/write.

## One-time setup

You need five accounts (some free, Fly.io and Twilio require a card on file). None
of this can be done on your behalf — an agent can't sign up for services, click
through OAuth consent screens, or complete carrier/billing verification for you.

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

### 5. Fly.io (the poller, ~90s polling)

1. Install `flyctl` and create an account at [fly.io](https://fly.io) (requires a
   card on file even for the smallest machine, though a tiny always-on
   `shared-cpu-1x`/1GB machine is typically a few dollars a month or less — 1GB,
   not 512MB, because Chromium needs the headroom).
2. From the **repo root** (not `poller/`), run `fly launch`. It'll detect
   [`poller/Dockerfile`](poller/Dockerfile) and [`fly.toml`](fly.toml) — let it
   regenerate/adjust `fly.toml` as needed rather than trusting the checked-in one
   blindly, since I couldn't test this against real Fly.io infrastructure (no
   Docker available in my environment). Decline any prompt to set up a Postgres/
   Redis database or a web/HTTP service — this app is a pure background worker
   with no port to expose.
3. Set secrets (these never go in `fly.toml` or get committed):
   ```bash
   fly secrets set \
     SUPABASE_URL=... \
     SUPABASE_SERVICE_KEY=... \
     SENDGRID_API_KEY=... \
     SENDGRID_FROM_EMAIL=... \
     PUBLIC_BASE_URL=... \
     TWILIO_ACCOUNT_SID=... \
     TWILIO_AUTH_TOKEN=... \
     TWILIO_FROM_NUMBER=...
   ```
4. `fly deploy`, then `fly logs` to confirm you see `SeatFinder poller starting`
   and repeating `poll start` / `poll finished` lines roughly every 90 seconds (a
   run that takes longer than that just pushes the next one back rather than
   overlapping — see [`poller/docker-entrypoint.sh`](poller/docker-entrypoint.sh)).
   Also check `fly status` to confirm the machine shows as running, not stopped.

**GitHub Actions fallback:** [`.github/workflows/poll.yml`](.github/workflows/poll.yml)
is still in the repo, manual-trigger-only (Actions tab → "Run workflow") — useful
if the Fly Machine is ever down and you want to poll once by hand. It needs the
same secrets, added under Settings → Secrets and variables → Actions → **Secrets**
tab (not Variables).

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

## The one real technical risk (confirmed in practice, not just theoretical)

AMC's seat picker is a page built for human buyers, not an API for third parties —
there's no official way to read live per-seat availability (AMC's real Seating API
is gated behind a restricted, contractual ecommerce tier). The poller works by
loading the same page a buyer sees and reading the rendered seat map, and cloud
providers' IP ranges (GitHub Actions, Fly.io, any VPS) are sometimes fingerprinted/
blocked by anti-bot systems.

This isn't hypothetical: during initial testing at a 60-second polling interval,
after roughly 25 minutes of sustained requests the Fly Machine's IP went from
scraping reliably to a **100% failure rate** — every showtime, every attempt,
consistently timing out — while the same URLs kept loading fine (in ~13s) from an
unrelated residential connection at the same time. That's the signature of the
source IP getting rate-limited or blocked, not a coincidence or a slow page.
Backed off to a 90-second interval afterward, but that's a 33% reduction in
request volume, not a guarantee it avoids the same outcome — it just hasn't been
running long enough yet to know.

If the poller logs `scrape looked blocked/failed` for a showtime and skips it that
round, and it's persistent (not a one-off), the practical levers, roughly in order
of how much they help: slow the polling interval down further (edit `sleep 90` in
[`poller/docker-entrypoint.sh`](poller/docker-entrypoint.sh) — a bigger jump, like
3-5 minutes, matters more than a small one), let it sit idle for a while to see if
the block/throttle is time-based and expires, or move the poller to a less-flagged
IP entirely (e.g. your own residential connection instead of any cloud provider).
