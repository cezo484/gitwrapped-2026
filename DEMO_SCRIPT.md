# Demo script — GitWrapped 2026 (60-second version)

## Elevator pitch (30 seconds)

"Every developer ships a year of work and gets nothing to show for it. GitWrapped
turns any GitHub username into a visual 2026 year in review — stars, pushes,
languages, top repos, superlatives, and a story written about your year. No login,
public data only, and it runs on Netlify's own primitives: AI Gateway writes the
story, Database keeps the community gallery."

## 60-second demo flow

1. Open the live site. (0:00)
2. Type `cezo484` and hit "Wrap my year". (0:05)
3. Slides appear: big numbers first — stars, repos, followers. (0:15)
4. Flip to the languages slide — the bar chart. Then top repos. (0:25)
5. Superlatives slide: Night Owl, Polyglot, Streak Keeper. (0:35)
6. The story slide — "Written by AI through Netlify AI Gateway". (0:42)
7. Download the PNG share card; show the gallery with saved cards. (0:50)
8. Close: "Built on Netlify AI Gateway + Netlify Database. Free, no login." (0:58)

## Backup plan (if the live demo fails)

- GitHub rate limit: show the pre-generated screenshots in `docs/` (taken during
  testing) and the `?u=cezo484` link.
- AI Gateway down: the story slide still renders with the labelled template
  story — point out the label as a feature, not a bug.
- No network for the demo machine: the static page still loads; show the slide
  structure and the code.

## 3-minute technical demo (for the written submission)

1. Problem (30s): year-in-review tools need logins, OAuth and private data.
2. Solution (30s): public GitHub API + honest labels + two Netlify primitives.
3. Live generation (60s): full flow above with a fresh username.
4. Primitives (30s): AI Gateway call in `netlify/functions/ai-story.js`
   (bare OpenAI SDK, injected credentials); Database migration + gallery
   function; graceful fallbacks in both.
5. Impact + what's next (30s): shareable cards, gallery, and a "team wrapped"
   mode as a follow-up.
