# Submission — GitWrapped 2026 (Netlify Unwrapped, Track 2)

## App

- **Name:** GitWrapped 2026
- **One-line description:** Type any GitHub username and get a visual 2026 year in review — stars, pushes, languages, top repos, superlatives and an AI-written story. Public data only, no login.
- **Live site URL:** (to be filled after deploy — Mehmet's step)
- **Track / theme:** Track 2 — year in review
- **Featured primitives used:** Netlify AI Gateway + Netlify Database
- **Netlify team slug:** mehmet-ongan
- **Code link:** (optional — repo link to be added if published)

## How the app uses the primitives

- **Netlify AI Gateway (core feature):** the "story of your year" slide is
  written by an LLM called through the gateway from the `ai-story` serverless
  function, using the OpenAI SDK with no credentials of its own. If the
  gateway is unavailable, a template story built only from the user's real
  numbers is shown instead, clearly labelled.
- **Netlify Database (core feature):** the community gallery. Users can save
  their Wrapped card; entries are stored in managed Postgres and listed
  newest-first. One entry per username per day.

## Submission steps (Mehmet's step — do not do without his go-ahead)

1. Deploy this folder to Netlify (new site on team `mehmet-ongan`), production.
   The first production deploy activates the AI Gateway.
2. Check AI is enabled for the team (on by default for credit-based plans;
   only act if it was turned off): as Team Owner, Team dashboard →
   **Projects** → **Team settings → AI enablement** → **Configure** on.
   No API key anywhere — the gateway injects credentials. The database
   provisions automatically on deploy.
3. Open the live site, generate `cezo484`, confirm the story is labelled
   AI-written and a gallery save works.
4. Submit at https://www.netlify.com/unwrapped/submit with the live URL, track,
   theme, primitives and team slug.
5. Deadline: **Monday, Dec 14, 2026, 11:59pm PT (Dec 15, 10:59am TRT)**.
   No new production deploys after submitting until winners are announced
   (Dec 18 finale).
6. If the app wins, Netlify contacts the account email; reply within
   10 business days with eligibility proof and tax forms (W-8BEN for non-US).
   See "If the app wins" below for the full preparation.

## If the app wins — payment and tax preparation

From the Official Rules, Section 8 (netlify.com/unwrapped/rules, read
2026-12-07). This is preparation, not a guarantee of winning — realistic
expectation is still most likely $0.

- **Contact:** Netlify emails the account holder after the Dec 18
  announcement. Winners are "potential winners" until verified.
- **Reply within 10 business days** with: proof of eligibility, a signed
  declaration of eligibility and release (where allowed by law), and tax
  forms — **IRS Form W-8BEN for non-US persons** (W-9 is for US persons
  only). Miss the deadline or fail verification and the prize is forfeited.
- **Payment:** cash prizes are paid **in USD through a rewards platform
  chosen by Netlify, within about 60 days after verification**. Winners may
  need to create an account with that platform and accept its terms.
  Netlify pays the platform's standard fees; the winner pays any other
  fees, such as currency conversion or bank charges.
- **Withholding:** Netlify reports prizes to tax authorities and withholds
  tax from cash prizes where the law requires. The rules say: **"US tax of
  up to 30% may be withheld from prizes paid to people outside the US,
  unless a tax treaty lowers it"**, and withholding on the value of credits
  may be taken from the cash prize. Netlify may hold a cash prize until it
  receives the required tax forms.
- **What to have ready:** a valid passport/ID (proof of eligibility), a
  completed **W-8BEN** (download from irs.gov; needs full name, country of
  citizenship, permanent address, date of birth, and a claim of treaty
  benefits if applicable), and bank details the rewards platform accepts
  for USD payouts.
- **Doğrulanamadı (not verified, do not assume):** whether the US–Türkiye
  tax treaty lowers the 30% withholding on a contest prize, and at what
  rate — the rules do not say, and no official source for this specific
  case was verified in this pass. Netlify and its rewards platform
  determine the actual withholding at payout. Turkish tax on the prize is
  the winner's own responsibility and was not verified here either.
- **Credits:** any credits won are added to the team account, have no cash
  value, cannot be transferred or exchanged for cash, and **must be
  redeemed by January 31, 2027**, after which unused credits expire.

## Verified rules (from netlify.com/unwrapped/rules, read 2026-12-07)

- Track 2: Dec 8, 12:00am PT – Dec 14, 11:59pm PT. Judging Dec 15–17.
  Winners announced Dec 18 livestream.
- Solo entry, 18+, Netlify account. Turkey is NOT in the excluded-countries
  list (Belarus, Brazil, China, Crimea, Cuba, DPR, Hong Kong, Iran, North
  Korea, LPR, Quebec, Russia, Syria, Venezuela + sanctioned regions).
- App must be new (created on/after Dec 1, 2026), deployed on Netlify,
  publicly accessible and free to use through Dec 31, 2026.
- Judging: pass/fail (theme fit, meaningful primitive use, rules) then
  Matt Biilmann + Wade Wegner score creativity / use of primitive / polish,
  equally weighted.
- Prizes: grand $3,000 / $1,500 / $1,000 + 10k credits each; per-track top 3
  $1,000 / $750 / $500 + 10k / 5k / 3k credits. Total cash $10,000. Cash paid
  in USD via a rewards platform within ~60 days after verification; US tax of
  up to 30% may be withheld from non-US winners unless a treaty lowers it.
- No video required. Entries in English. AI-assisted apps count as the
  entrant's own work when the entrant directed the build.

## Open items before submit

- [ ] Deploy to Netlify (Mehmet's step)
- [ ] Check AI is enabled for the team (on by default; see steps above);
      confirm first production deploy activates the gateway
- [x] Local headless-browser click-test of the full flow (27/27, 2026-12-07)
- [ ] Live-browser re-check after deploy: story labelled "AI" (not
      template), gallery save works
- [ ] Fill in the live site URL above
- [ ] Submit at netlify.com/unwrapped/submit (Mehmet's step)

## Cost (verified from Netlify's official pricing/docs, 2026-12-07)

Free plan: $0, 300 credits/month, hard limit — it can never charge.
Production deploy 15 credits; AI inference 180 credits per $1 of model
usage (one gpt-4o-mini story ≈ 0.014 credits, estimate); database storage
currently free, compute/bandwidth draws credits. Deploying and running
this for the contest costs $0. Full detail in README.md.

## Realistic expectation

Most likely $0. Prizes go to the top 3 overall and top 3 per track only.
