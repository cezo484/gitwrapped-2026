# GitWrapped 2026

**Your 2026, wrapped in code.** Type any GitHub username and get a visual year
in review: stars, pushes, languages, top repos, superlatives and a story
written about your year. Public data only. No login.

Entry for **Netlify Unwrapped 2026 — Track 2 (work tools / year in review)**.

## Primitives used (Track 2 featured primitives)

- **Netlify AI Gateway** — writes the personal 2026 narrative. The
  `ai-story` serverless function calls the OpenAI SDK with no credentials of
  its own; the gateway injects them at runtime. If the gateway is unavailable,
  a deterministic template story built only from the user's real numbers is
  used instead, and the page says which one it is.
- **Netlify Database** — powers the community gallery. Saved Wrapped cards are
  stored in managed Postgres (`gallery_entries` table, migration in
  `netlify/database/migrations/`). One entry per username per day.

## How it works

1. The browser fetches public GitHub data: profile, first 100 public repos,
   and up to 200 public events (GitHub REST API, no token needed).
2. Stats are computed locally in the browser (`shared/stats.js`). Pushes / PR /
   active-day numbers come from public events, so they are a lower bound — the
   UI labels them as public activity, never as an exact yearly total.
3. The AI story is requested from `POST /api/ai-story`. The share card is drawn
   on a canvas (1080x1350 PNG download) and the Wrapped link is shareable via
   `?u=username`.
4. Saving to the gallery is opt-in and stores only username, public stats and
   the story text.

## Project layout

```
index.html / styles.css / app.js     Static app (no build step)
shared/stats.js                     Pure stats/story/validation logic
netlify/functions/ai-story.js       AI Gateway narrative (POST /api/ai-story)
netlify/functions/gallery.js        Gallery read/write (GET/POST /api/gallery)
netlify/database/migrations/        Postgres schema for the gallery
netlify.toml                        Security headers + CSP
tests/                              node:test suites
```

## Run locally

```bash
npm install
npm test            # unit + function fallback tests
npm run serve       # http://localhost:4173 — static preview
                    # (functions /api/* need `netlify dev` or a deploy;
                    #  the app degrades gracefully without them)
```

## Deploy (Mehmet's step — needs his Netlify account)

Deploy via Git-connected site or Netlify CLI (`netlify deploy --prod`) so the
build command (`npm ci`) runs and the functions get their dependencies.
Drag-and-drop deploy alone does NOT install function dependencies — do not
use it for this project.

1. Create a new Netlify site from this folder on team `mehmet-ongan`, production.
   The first production deploy activates the AI Gateway (the gateway does not
   work before a project has had at least one production deploy — Netlify
   AI Gateway quickstart).
2. Check AI is enabled for the team (it is on by default for credit-based
   plans; only do this if it was turned off): as Team Owner, go to the Team
   dashboard → **Projects** → **Team settings → AI enablement** →
   **Configure** to turn AI features on (Netlify docs, "Manage AI features").
   No API key is needed anywhere — the gateway injects credentials.
3. The database provisions automatically on deploy because `@netlify/database`
   is a dependency and the migration is committed.
4. Verify: open the live site, generate `cezo484`, check the story is labelled
   AI-written and the gallery save works.
5. Submit at netlify.com/unwrapped/submit before **Dec 14, 2026 11:59pm PT**
   (Dec 15, 10:59am TRT). No new production deploys after submitting until
   winners are announced (Dec 18).

## Cost — verified from Netlify's official pricing/docs, 2026-12-07

The team is on the **Free plan: $0, 300 credits/month, hard limit — it can
never charge**. When credits run out, sites pause until the next cycle; no
bill is possible. Rates (Netlify docs, "Pricing for AI features" and
"Credit-based pricing plans"):

- Production deploy: **15 credits** each. Deploy previews are free.
- AI inference (AI Gateway): **180 credits per $1 USD of model usage**.
  One story is ~200 input tokens + at most 220 output tokens of
  `gpt-4o-mini` (OpenAI list price $0.15 / $0.60 per 1M tokens) — about
  **0.014 credits per story, an estimate from that arithmetic**. The whole
  Free month covers ~$1.67 of model usage, i.e. tens of thousands of
  stories; contest usage (a few dozen to a few hundred stories during
  judging) is negligible.
- Database: available on credit-based plans only; an active database draws
  credits for compute and bandwidth, **storage is currently free** (Netlify
  Database docs). This gallery is one tiny table, a few rows — negligible.
- The 300 credits are shared across the whole team, including the other
  sites on it (e.g. the donation site) — keep production deploys few and
  test with deploy previews.

Bottom line: **deploying and running this for the contest costs $0, and the
Free plan cannot bill anything.**

## Tested

- `npm test`: **18/18 pass** (stats, story, validation, function handlers
  incl. direct-handler and migration-consistency tests).
- Headless-Chromium click-through: **27/27 steps pass** — generate, slides,
  PNG download (1.6 MB), copy link, gallery fallback, `?u=` preset,
  unknown-user error, mobile 390px. See TEST_REPORT.md for the method note
  (GitHub API was mocked with fixtures from the verified live stats; the
  live-browser re-check after deploy is still the final proof).
- Live GitHub API check for `cezo484` (2026-12-07): 134 pushes, 3 PRs,
  7 issues, 19 active days, 12-day streak, 2 stars.

## Rules compliance (verified from the official rules page)

- Track 2, theme "year in review", new app created after Dec 1, 2026.
- Uses both Track 2 featured primitives for core features.
- Free to use, publicly accessible, no login, no payment.
- Turkey is NOT on the excluded-countries list; entry is solo.
- No video required. Entries in English.

## Realistic expectation

Most likely $0 — prizes go to the top 3 overall ($3,000 / $1,500 / $1,000)
and top 3 per track ($1,000 / $750 / $500). Total cash pool $10,000.
