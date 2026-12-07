# Test report — GitWrapped 2026

Date: 2026-12-07. Tester: subagent (build + automated tests + live API checks
+ headless-browser click-through + direct function-handler tests).
No live production deploy exists yet — the deploy-only items are listed at
the bottom.

## Automated tests — 18/18 pass

`npm test` (`node --test tests/stats.test.js tests/functions.test.js
tests/functions-direct.test.js tests/migration.test.js`):
- computeStats: owned-repo sums exclude forks; only 2026 events counted;
  streak, busiest month, night share; empty-year graceful zeros.
- deriveSuperlatives: awards match stats; Quiet Builder fallback.
- templateStory: states only real numbers from the stats object.
- validateGalleryEntry: accepts good entries; rejects bad usernames,
  non-allowlisted avatar hosts, over-long usernames.
- ai-story handler (unit + direct): template fallback when gateway not
  configured; 400 on bad JSON / missing stats; 413 on oversized body;
  405 on wrong method; still template fallback when a key is set but the
  model call fails (no crash).
- gallery handler (unit + direct): GET reports `{configured:false}` with no
  DB; POST validates before touching the DB (400 on invalid input); POST of
  a valid entry with no DB returns `{configured:false}` instead of crashing.
- migration consistency: exactly one migration in
  `netlify/database/migrations/`, named `<number>_<slug>.sql` per the
  official docs; it creates `gallery_entries` with every column the
  gallery function inserts/selects, plus the
  `UNIQUE (username, generated_date)` constraint the `ON CONFLICT` clause
  needs.

Syntax: `node --check` passes on app.js, shared/stats.js, both functions.

## Headless-browser click-through — 27/27 steps pass (2026-12-07, 18:17 TRT)

Driver: real headless Chromium (Playwright cache, chromium-1255) driven over
CDP by `~/workspace/gw-browser-test/cdp-test.mjs` — no Playwright dependency.
App served by `python3 -m http.server` on localhost:4173 (static preview, no
functions). Screenshots + results JSON in `~/workspace/gw-browser-test/`.

- Home loads, generator form present, gallery shows the honest fallback
  ("Gallery is unavailable right now.").
- Generate for `cezo484`: status "Done", profile card renders, first slide
  shows real stats, 6 slide dots rendered.
- Slide navigation: Next advances to the activity slide, which shows the
  verified numbers (134 pushes, 19 active days); Prev goes back; dot 6
  opens the story slide, labelled "Template story from your real numbers
  (AI Gateway unavailable)", and the story states only real numbers
  (134 pushes, 3 PRs).
- Share card canvas paints (615 distinct sampled colours); PNG download
  produces a real 1.6 MB file (`gitwrapped-2026-cezo484.png`); copy link
  reports `http://localhost:4173/?u=cezo484`; gallery save shows the honest
  "not set up on this deploy yet" message.
- `?u=cezo484` auto-generates on load; an unknown username shows the
  friendly "No GitHub user named …" error.
- Mobile 390px: no horizontal overflow. Zero console errors, zero page
  exceptions, zero unexpected failed network requests.

Method note (read this before trusting the 27/27): this VM's egress proxy
does not work for Chrome, so the GitHub API calls were fulfilled locally
via CDP Fetch interception using **synthetic fixtures**
(`~/workspace/gw-browser-test/gen-fixtures.mjs`) modelled on the verified
live cezo484 stats below (134 pushes, 3 PRs, 7 issues, 19 active days,
12-day streak, 2 stars, JavaScript on 18 repos, 67 repos, 200 events).
The live API path itself was verified separately with curl (see below), so
the click test proves the app's UI/flow code, not the network path. The
avatar image also cannot load in this VM; the app's initials fallback was
exercised instead (see defect 5). A live-browser re-check after deploy is
still the final proof for the real GitHub + AI Gateway + Database paths.

Second run (2026-12-07, 18:30 TRT): the same 27/27 against
`~/workspace/gw-browser-test/api-server.mjs` (port 4175), a minimal Node
server that serves the static files and routes `/api/ai-story` and
`/api/gallery` to the real function handlers over HTTP. With real handlers
the gallery fallback reads "The community gallery activates once the
site's database is provisioned on Netlify." (`{configured:false}` path)
instead of the static server's "unavailable right now" (404 path) — both
honest, both correct. This run proves the browser → HTTP → handler chain
end to end, including the template-story fallback over a real POST.

`netlify dev` was NOT run: the Netlify CLI download stalls on this VM's
egress proxy (both `npx netlify-cli` and a local `npm install netlify-cli`
made no progress in 10+ minutes and were stopped). It is covered by the
direct handler tests (10/10) plus the api-server run above. Note `netlify
dev` could not have tested the live AI Gateway anyway (it needs a
production deploy first, per Netlify's docs) nor the real Database (it
needs a linked site + login, i.e. an account action).

## Live GitHub API test (user: cezo484, 2026-12-07)

- Profile + 67 repos + 200 public events fetched successfully.
- Result: 134 pushes, 3 PRs, 7 issues, 19 active days, 12-day best streak,
  2 stars; top language JavaScript (18 repos); awards Polyglot, Steady
  Shipper, Push Machine; template story states only real numbers.
- **Bug found and fixed by this test:** the Events API returns NO commit
  counts in PushEvent payloads (no `size`, no `commits` array), so the first
  version reported "0 commits". The metric was changed to pushes (counted per
  PushEvent) across code, tests and docs, and the UI labels it as a lower
  bound from the most recent 200 public events.

## Local static serve test

`python3 -m http.server 4173`: `/` 200, `/styles.css` 200, `/app.js` 200,
`/shared/stats.js` 200, `/api/ai-story` 404 (expected — no functions on a
static server; the app falls back to the template story and a gallery notice).

## Defects found and fixed during testing

1. PushEvent commit counting impossible (see above) — metric changed to pushes.
2. gallery POST returned 200 for invalid input when no DB existed
   (`getDatabase()` threw before validation) — validation now runs first.
3. `node --test tests/` fails on this Node version — test script now lists
   the files explicitly.
4. **Avatar load could stall the post-generate scroll (found by the click
   test):** `loadAvatar()` awaited the avatar image with no timeout, so a
   slow/blocked avatar host delayed the scroll to the results (and kept the
   generate button disabled) for seconds. Fixed: 4-second timeout, then
   initials are drawn. The button is also re-enabled and the page scrolled
   as soon as results render, before the canvas work — `drawShareCard`
   already guards against stale stats, so an overlapping generate cannot
   paint the wrong card.
5. **Profile avatar showed an empty circle when the image failed to load
   (found by the click test):** the profile `<img>` had no error fallback.
   Fixed: initials sit behind the avatar; `onerror` removes the broken
   image and reveals them. Same `onerror` guard added to gallery avatars.
6. **Gallery save said "try again in a moment" when no function route exists
   (found by the click test):** on a static preview the POST returns 501,
   which is permanent, not transient. Fixed: 404/501 now show the honest
   "Gallery is not set up on this deploy yet" message, same as the
   `{configured:false}` case.

## Harness bugs found (test code only, not the app)

- The first click-test runs failed on below-fold buttons (Next, download,
  copy, gallery save) because the driver clicked viewport coordinates of
  elements that were off-screen, and on the not-found test because the
  page was still smooth-scrolling when coordinates were read. Fixed in the
  driver: scroll each element into view with instant scrolling before
  clicking.
- The driver reused one Chrome profile across runs, which served a stale
  cached `app.js` after edits and silently invalidated the scroll/avatar
  checks. Fixed: fresh profile per run + cache disabled.
- The GitHub API mock initially failed with "Failed to fetch" because the
  fulfilled response lacked `Access-Control-Allow-Origin: *`. Fixed in the
  driver; the app was never at fault.

## Not tested (open items — deploy only)

- **AI Gateway live call** — needs a production deploy + AI enabled in the
  dashboard. The fallback path is tested; the live path (gpt-4o-mini via
  gateway) is verified only after first deploy. If the model is unsupported,
  the function falls back to the template story.
- **Netlify Database live** — needs a deploy; migration + handler logic are
  written and cross-checked per the official docs, but provisioning is
  unverified until deploy.
- **Live-browser re-check** — the click test ran in this VM's headless
  Chrome with mocked GitHub responses (see method note above). After deploy,
  re-check the real flow once in a normal browser: generate `cezo484`,
  story labelled "AI", gallery save works.
