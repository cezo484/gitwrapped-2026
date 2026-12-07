# Architecture — GitWrapped 2026

## Stack

- **Frontend:** static HTML + CSS + vanilla JS (ES modules). No build step, no
  framework, no webfonts. Publish directory is the project root.
- **Data:** GitHub REST API v3, client-side, unauthenticated (60 req/hour/IP),
  optional in-memory personal access token (never stored).
- **Serverless:** two Netlify Functions (Request/Response style, ESM).
  - `ai-story` — Netlify AI Gateway via the OpenAI SDK (`gpt-4o-mini`).
  - `gallery` — Netlify Database (`@netlify/database`, managed Postgres).
- **Persistence:** one table, `gallery_entries`, created by migration
  `20261208000000_create_gallery.sql` (auto-applied on deploy).

## Data flow

```
Browser
  ├─ GET api.github.com/users/{u}                  profile
  ├─ GET api.github.com/users/{u}/repos?per_page=100
  ├─ GET api.github.com/users/{u}/events/public (pages 1-2)
  ├─ computeStats()              shared/stats.js (pure, tested)
  ├─ render slides + profile     app.js
  ├─ POST /api/ai-story {stats}  → {story, source: ai|template}
  ├─ canvas 1080x1350           share card PNG (download)
  └─ POST /api/gallery (opt-in)  save to community gallery

Function ai-story
  ├─ validate + sanitise stats (allowlist of numeric fields)
  ├─ if no OPENAI_API_KEY (gateway off) → template story
  ├─ else OpenAI chat completion (25 s timeout race)
  └─ on any error → template story (never fails the page)

Function gallery
  ├─ GET  → latest 24 entries, or {configured:false}
  ├─ POST → validate entry → INSERT ... ON CONFLICT (username, date) DO UPDATE
  └─ any DB error → {configured:false} (gallery degrades, app unaffected)
```

## Failure modes (all handled)

| Failure | Behaviour |
|---|---|
| GitHub user not found (404) | Friendly error, no crash |
| GitHub rate limit (403) | Shows reset time + token hint |
| AI Gateway not configured | Template story, labelled as such |
| AI Gateway error / timeout | Template story, labelled as such |
| Database not provisioned | Gallery shows "not set up yet", save disabled gracefully |
| Avatar CORS failure | Share card falls back to initials |
| User with 0 repos / no 2026 events | Zero states with friendly copy |
| Functions unreachable (static preview) | Story + gallery fall back, core Wrapped still works |

## Security model

- No secrets in the browser. The GitHub token (optional) lives in tab memory
  only. The AI Gateway credentials are injected server-side by Netlify.
- Strict CSP in netlify.toml (no inline scripts, no external scripts).
- All user-derived strings are HTML-escaped before rendering; gallery avatar
  URLs must match `https://avatars.githubusercontent.com/`.
- Gallery input validated server-side; parameterised SQL only.
- No personal data collected: no analytics, no cookies, no tracking.

## Costs (free plan)

- Static hosting + Functions: within Netlify free plan.
- AI Gateway: credit-metered per call; one short completion per Wrapped.
  If credits run out, the template fallback keeps the app working.
- Database: active DB consumes credits for compute/bandwidth; storage free.
  A pause from exhausted credits does not disqualify the entry per the rules.
