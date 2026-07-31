# Pings — Backend API

Real backend for the Pings frontend: news aggregation + AI rewriting/classification,
vocabulary & GK content, exams, saved items, Daily Ritual streaks, and user settings.

Node.js + Express + PostgreSQL (via Prisma). Designed to be deployed once and then called
by the Pings frontend instead of the browser-side RSS/CORS-proxy demo logic.

---

## 1. What this replaces in the frontend demo

| Frontend demo behavior | This backend does instead |
|---|---|
| Fetches RSS live in the browser via a public CORS proxy | Fetches RSS server-side on a schedule, stores results in Postgres |
| Calls Claude directly from the browser for headline rewriting/classification | Same Claude calls, but server-side, on a schedule — the app just reads pre-processed data |
| `localStorage`-free, session-only saved items / streaks / test history | Persisted per-user in Postgres, survives refreshes and devices |
| Simulated Google/Facebook/LinkedIn/phone sign-in | Real token verification against each provider + JWT session issuance |

---

## 2. Local setup

```bash
git clone <this-folder-as-a-repo>
cd pings-backend
npm install
cp .env.example .env      # then fill in the values (see section 4)
```

You need a Postgres database. Easiest local option:

```bash
docker run --name pings-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=pings -p 5432:5432 -d postgres:16
```

Then:

```bash
npx prisma migrate dev --name init   # creates tables
npm run seed                         # loads starter vocabulary, GK facts, job listings
npm run dev                          # starts the API on http://localhost:4000
```

Visit `http://localhost:4000/health` — you should see `{ "ok": true }`.

On boot, the server also runs one news-refresh cycle immediately (fetching all configured
RSS sources, rewriting headlines, classifying categories) so `/news` won't be empty.

---

## 3. Project structure

```
src/
  server.js          # app entry point, mounts all routes
  config/prisma.js    # shared Prisma client
  middleware/auth.js  # JWT verification
  services/
    rss.js             # RSS fetching + parsing
    claude.js           # headline rewrite / category classify / MCQ generation
    scheduler.js        # cron job that ties rss.js + claude.js together
  routes/
    auth.js, news.js, vocabulary.js, gk.js, jobs.js,
    saved.js, ritual.js, exam.js, settings.js
prisma/
  schema.prisma       # full data model
  seed.js             # starter content
```

---

## 4. Environment variables

See `.env.example` for the full list. The only ones required to get the server running
at all are `DATABASE_URL` and `JWT_SECRET`. Everything else unlocks a specific feature:

- **`ANTHROPIC_API_KEY`** — required for headline rewriting, category classification, and
  saved-GK quiz generation. Without it, those features fail gracefully (fall back to
  original headlines / a default category / an empty quiz) rather than crashing.
- **`GOOGLE_CLIENT_ID`** — required for `/auth/google`. Get this from
  [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
  Create an OAuth 2.0 Client ID (type: Web application), and use the matching client-side
  SDK (Google Identity Services) in the frontend to get an `idToken` to send here.
- **`FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET`** — from
  [Facebook for Developers](https://developers.facebook.com/apps) → your app → Settings → Basic.
- **`LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`** — from
  [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps). Request the
  "Sign In with LinkedIn using OpenID Connect" product on the app.
- **`TWILIO_*`** — from [Twilio Console](https://console.twilio.com/). Create a Verify
  Service (Verify → Services) and use its SID as `TWILIO_VERIFY_SERVICE_SID`.

If you don't have a provider's credentials yet, that sign-in method will simply return
an error when called — the rest of the API works fine without it.

---

## 5. Deploying

### Option A — Render (easiest, uses `render.yaml`)

`render.yaml` deploys this as a **native Node.js service** (not Docker) on Render's **free** plan for both the web service and database — no credit card required, and no Docker/OpenSSL complexity to worry about. Two honest tradeoffs of the free tier, worth knowing upfront:
- The free web service **spins down after 15 minutes of no traffic**, and takes ~30-60 seconds to wake back up on the next request. Fine for testing, not for a snappy production feel.
- The free Postgres database **is deleted after 30 days**, no grace period. The moment you have real users saving real data, upgrade the database to a paid plan ($6-7/month) in Render's dashboard — don't leave it on free once it matters.

1. Push this folder to a GitHub repo.
2. In Render, click **New → Blueprint**, point it at the repo. Render reads `render.yaml`
   and provisions a web service + managed Postgres automatically.
3. Fill in the env vars marked `sync: false` in the Render dashboard (Anthropic key, OAuth
   secrets, `CLIENT_ORIGIN` = your frontend's URL).
4. Deploy. Render runs `npm install`, generates the Prisma client, then on startup pushes
   the schema straight to the database (`prisma db push`) and starts the server — no
   Docker image, no separate migration files needed.
5. Seed starter content — Render's free tier doesn't include Shell access, so instead of running a
   command, just visit this URL once in your browser (replacing with your real domain and the
   `SEED_KEY` value Render generated for you, visible in the service's Environment tab):
   ```
   https://your-backend-url.onrender.com/admin/seed?key=YOUR_SEED_KEY
   ```
   You'll get back a small JSON confirmation. Safe to visit more than once — it skips re-seeding
   if the database already has content.

### Option B — Railway

1. `railway init` in this folder, then `railway up`.
2. Add a Postgres plugin from Railway's dashboard — it sets `DATABASE_URL` automatically.
3. Set the remaining env vars in Railway's Variables tab.
4. Railway detects the `Procfile` and runs the `release` step (migrations) before `web`.

### Option C — Docker on any VPS

```bash
docker build -t pings-api .
docker run -d -p 4000:4000 --env-file .env pings-api
```

Put this behind Nginx/Caddy with a TLS certificate (Let's Encrypt) so the frontend can
call it over HTTPS.

### Option D — Neon / Supabase for just the database

If you'd rather host the app on Render/Railway/Vercel but want a serverless Postgres,
create a database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and
paste its connection string into `DATABASE_URL` — everything else stays the same.

---

## 6. Connecting the Pings frontend

Once deployed, the frontend needs one change: replace the in-browser RSS+CORS-proxy
fetching and `localStorage`-free state with calls to this API's base URL, e.g.:

```js
const API_BASE = "https://pings-api.onrender.com";

fetch(`${API_BASE}/news?lang=en&category=politics`)
  .then((r) => r.json())
  .then(({ items }) => setItems(items));
```

For authenticated routes, send the JWT from `/auth/*` as a Bearer token:

```js
fetch(`${API_BASE}/saved/news`, {
  headers: { Authorization: `Bearer ${token}` },
});
```

Happy to wire this into the actual frontend code next — just say the word and I'll
replace the demo's local fetching/state with real calls to these endpoints.

---

## 7. API reference (summary)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/google` `/auth/facebook` `/auth/linkedin` | – | Verify provider token, return JWT |
| POST | `/auth/phone/send-code` `/auth/phone/verify` | – | Phone OTP sign-in |
| GET/DELETE | `/auth/me` | ✓ | Current user / delete profile |
| GET | `/news` | – | My Feed (lang, category, search, limit) |
| GET | `/news/trending` | – | Trending tab |
| GET | `/news/timeline` | – | Timelines tab |
| GET | `/news/topic` | – | Keyword-based topic drill-down (FIFA, Monsoon Flood, etc.) |
| GET | `/vocabulary` | – | Words + linkers |
| GET | `/gk` | – | GK facts by category/day |
| GET | `/jobs` | – | Job listings grouped by org |
| GET/POST | `/saved/news` `/saved/vocabulary` `/saved/gk` | ✓ | List / toggle saves |
| GET/POST/DELETE | `/saved/folders` | ✓ | Customise folders |
| GET/POST | `/ritual` `/ritual/onboarding` `/ritual/check-in` `/ritual/display-badge` | ✓ | Daily Ritual |
| GET | `/exam/quiz` | ✓ for `resource=saved` | Generate a quiz |
| POST | `/exam/results` | ✓ | Record a quiz attempt |
| GET | `/exam/history` | ✓ | Test history + analysis |
| GET/PATCH | `/settings` | ✓ | All Settings-page preferences |
| POST | `/settings/pause` `/settings/resume` | ✓ | Notification pause |

---

## 8. Known limitations to be upfront about

- **OAuth verification code is real and correct, but untested against live credentials**
  since this environment has no way to obtain real Google/Facebook/LinkedIn app secrets.
  The pattern (verify token server-side against the provider, never trust client-supplied
  profile data) is standard and correct — you'll just need to plug in real app credentials
  and confirm end-to-end once you have them.
- **The Claude-based GK quiz generation runs live per-request** for saved-resource exams,
  which adds latency (a few seconds) and API cost per exam started. For the "open resource"
  GK exam, consider pre-generating and caching a question bank instead of generating on
  every request, once you have real usage.
- **No image resizing/CDN** — article images are linked directly from source RSS feeds.
