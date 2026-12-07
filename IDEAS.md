# Idea scoring — Netlify Unwrapped, Track 2 (work tools / year in review)

Scored per Hackathon Master Pro weights: Innovation 25, Technical feasibility 20,
Real-world impact 20, Sponsor integration 15, UX 10, Demo quality 10. Total /100.

| # | Idea | Inn | Feas | Imp | Spon | UX | Demo | Total |
|---|------|-----|------|-----|------|----|------|-------|
| 1 | **GitWrapped — GitHub Year in Review generator** (CHOSEN) | 20 | 18 | 18 | 14 | 9 | 9 | **88** |
| 2 | OpenSource Wrapped — maintainer repo yearbook | 18 | 17 | 16 | 13 | 8 | 8 | 80 |
| 3 | PR Pal — pull-request yearbook with superlatives | 19 | 16 | 14 | 12 | 8 | 8 | 77 |
| 4 | ShipLog — team shipping digest | 15 | 16 | 15 | 12 | 8 | 8 | 74 |
| 5 | StackStory — language evolution timeline | 16 | 17 | 13 | 11 | 8 | 8 | 73 |
| 6 | GoalGetter — goals review with AI reflection | 12 | 18 | 13 | 8 | 8 | 8 | 67 |
| 7 | DeployDiary — Netlify deploy year in review | 17 | 9 | 12 | 14 | 6 | 6 | 64 |
| 8 | HabitLens — reading/learning review | 16 | 12 | 12 | 8 | 7 | 7 | 62 |
| 9 | Inbox Zero Wrapped — email year in review | 18 | 7 | 14 | 8 | 6 | 6 | 59 |
| 10 | GiftGraph — gift recommender | — | — | — | — | — | — | excluded: Track 1 theme, not eligible for Track 2 |

## Why GitWrapped wins

- **Real public data, no login.** GitHub public API gives profile, repos, stars,
  languages and public events. Anyone can try it in 10 seconds, including the
  judges — no account, no OAuth, no test credentials needed.
- **Both Track 2 primitives, used for real.** Netlify AI Gateway writes a
  personal 2026 narrative + superlatives from the stats (core feature, not
  decoration). Netlify Database powers a public gallery of saved Wrapped cards
  (core social feature). Either primitive alone would qualify; both together is
  the strongest possible "use of the primitive" story.
- **Demo quality.** A generated Wrapped is visual by nature: big numbers, slides,
  a downloadable share card. The demo is the product.
- **Feasibility.** Static site + two small serverless functions. No build step,
  no database to self-host, no secrets in the browser.

## Copy risk (honest note)

"GitHub Wrapped" style apps exist (github-wrapped clones, readme stats cards).
The theme itself is "year in review", so similar entries are expected. Our
differentiation is execution, not the bare concept:

- AI-written narrative + rule-based superlatives (not just charts)
- Public gallery persisted in Netlify Database (community layer)
- Downloadable 1080x1350 share card rendered in-browser
- Honest data labels: numbers are labelled as what they are (public events,
  first 100 repos), nothing is presented as an exact yearly total when it is an
  approximation
- No login, no tracking, nothing stored unless the user opts in to the gallery

## Folded-in features

- PR Pal's superlatives idea (Night Owl, Polyglot, Streak Keeper...) is built
  into GitWrapped as the awards slide.
- StackStory's language timeline is built in as the languages slide.
- OpenSource Wrapped's "top repo" angle is built in as the top-repos slide.
