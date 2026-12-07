# Security review — GitWrapped 2026

Reviewed 2026-12-07 (static review of project-owned code; no live attack
testing, no third-party systems touched).

## What was checked

- **Injection:** all GitHub-derived strings (username, name, bio, repo names,
  descriptions) pass through `esc()` before `innerHTML`. Gallery entries are
  rendered escaped. SQL uses parameterised `db.sql` templates only.
- **Secrets:** no API keys, tokens or credentials in the repo. The optional
  GitHub token is held in a JS variable only (never localStorage, never sent
  anywhere except api.github.com). AI Gateway credentials are injected by
  Netlify at runtime, never in code.
- **Auth / access control:** no login, no sessions, no admin surface. Gallery
  POST is public by design (opt-in, public data only) and limited to one entry
  per username per day by a UNIQUE constraint.
- **Abuse:** `ai-story` enforces an 8 KB body cap and a 25 s timeout; the
  prompt is built from allowlisted numeric fields only. `gallery` validates
  username format, avatar host allowlist and string lengths.
- **CSP / headers:** strict Content-Security-Policy (self only, plus
  api.github.com for data and avatars.githubusercontent.com for images),
  X-Frame-Options DENY, nosniff, restrictive Permissions-Policy.
- **Privacy:** no analytics, no cookies, no tracking. Only public GitHub data
  is read. Nothing is stored unless the user clicks "Save to public gallery".
- **Dependencies:** `openai` and `@netlify/database` only (installed via npm,
  lockfile committed). No other runtime dependencies.

## Known limitations

- Gallery POST has no CAPTCHA: a determined actor could fill the gallery with
  junk public usernames. Impact is cosmetic (public data only); entries are
  capped at 24 shown and one per username per day. Acceptable for a hackathon.
- Unauthenticated GitHub API (60 req/hour/IP) can be exhausted by heavy use;
  the app surfaces the reset time and accepts an optional token.
- The AI story model (`gpt-4o-mini`) is a guess at gateway support: if the
  gateway rejects the model, the function falls back to the template story
  instead of failing. Verified behaviour after first production deploy.
- Canvas share card depends on the avatar host allowing CORS; failure falls
  back to initials (no crash, no tainted canvas).
