// Shared pure logic for GitWrapped.
// No DOM, no fetch, no Node-only APIs: imported by the browser app, the
// Netlify Functions, and the node tests alike.

export const REVIEW_YEAR = 2026;

/**
 * Compute Wrapped stats from raw GitHub API payloads.
 * profile: GET /users/{login}
 * repos:   GET /users/{login}/repos?per_page=100&sort=updated (first page only)
 * events:  GET /users/{login}/events/public (up to 2 pages, 100 each)
 *
 * Honesty rules built into the output:
 * - pushes/prs/issues/active-days/streak come from public EVENTS only, so they
 *   are labelled "public activity" in the UI. They are a lower bound, never
 *   presented as an exact yearly total. The events feed only returns the most
 *   recent ~200 events, so for very active users the window covers weeks,
 *   not the whole year.
 * - Pushes are counted, not commits: the Events API does not return commit
 *   counts in PushEvent payloads (no `size`, no `commits` array), so each
 *   PushEvent counts as one push.
 * - repos are capped at the first 100 returned by the API; stars/forks are
 *   summed over those repos and labelled accordingly when the user has more.
 */
export function computeStats(profile, repos, events) {
  const owned = repos.filter((r) => !r.fork);
  const stars = owned.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const forks = owned.reduce((s, r) => s + (r.forks_count || 0), 0);

  const topRepos = [...owned]
    .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    .slice(0, 3)
    .map((r) => ({
      name: r.name,
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      language: r.language || null,
      description: r.description || "",
      url: r.html_url,
    }));

  // Languages: count of owned repos whose primary language is X.
  const langCounts = {};
  for (const r of owned) {
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  }
  const languages = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([language, count]) => ({ language, count }));

  // 2026 public events.
  const y2026 = events.filter(
    (e) => typeof e.created_at === "string" && e.created_at.startsWith(String(REVIEW_YEAR))
  );

  let pushes = 0;
  let prs = 0;
  let issues = 0;
  let starred = 0;
  let createdRepos = 0;
  const activeDays = new Set();
  const monthCounts = new Array(12).fill(0);
  const hourCounts = new Array(24).fill(0);
  const weekdayCounts = new Array(7).fill(0);

  for (const e of y2026) {
    const d = new Date(e.created_at);
    if (Number.isNaN(d.getTime())) continue;
    activeDays.add(e.created_at.slice(0, 10));
    monthCounts[d.getUTCMonth()] += 1;
    hourCounts[d.getUTCHours()] += 1;
    weekdayCounts[d.getUTCDay()] += 1;

    if (e.type === "PushEvent") {
      // One push per PushEvent: the API payload carries no commit count.
      pushes += 1;
    } else if (e.type === "PullRequestEvent") {
      if (e.payload && e.payload.action === "opened") prs += 1;
    } else if (e.type === "IssuesEvent") {
      if (e.payload && e.payload.action === "opened") issues += 1;
    } else if (e.type === "WatchEvent") {
      starred += 1;
    } else if (e.type === "CreateEvent") {
      if (e.payload && e.payload.ref_type === "repository") createdRepos += 1;
    }
  }

  const busiestMonth = monthCounts.indexOf(Math.max(...monthCounts));
  const nightHours = hourCounts.slice(0, 6).reduce((a, b) => a + b, 0);
  const morningHours = hourCounts.slice(6, 12).reduce((a, b) => a + b, 0);
  const totalHours = hourCounts.reduce((a, b) => a + b, 0) || 1;
  const nightShare = nightHours / totalHours;
  const morningShare = morningHours / totalHours;
  const weekend = (weekdayCounts[0] || 0) + (weekdayCounts[6] || 0);
  const weekendShare = weekend / totalHours;

  // Longest streak of consecutive active days in 2026.
  const sortedDays = [...activeDays].sort();
  let streak = 0;
  let best = 0;
  let prev = null;
  for (const day of sortedDays) {
    const t = new Date(day + "T00:00:00Z").getTime();
    if (prev !== null && t - prev === 86400000) streak += 1;
    else streak = 1;
    if (streak > best) best = streak;
    prev = t;
  }

  const joinedYear = profile.created_at ? new Date(profile.created_at).getUTCFullYear() : null;

  return {
    username: profile.login,
    name: profile.name || profile.login,
    avatarUrl: profile.avatar_url || "",
    bio: profile.bio || "",
    profileUrl: profile.html_url,
    followers: profile.followers || 0,
    following: profile.following || 0,
    publicRepos: profile.public_repos || 0,
    reposSeen: repos.length,
    joinedYear,
    stars,
    forks,
    topRepos,
    languages,
    pushes2026: pushes,
    prs2026: prs,
    issues2026: issues,
    starred2026: starred,
    createdRepos2026: createdRepos,
    activeDays2026: activeDays.size,
    bestStreak2026: best,
    busiestMonth2026: busiestMonth,
    nightShare2026: Math.round(nightShare * 100),
    morningShare2026: Math.round(morningShare * 100),
    weekendShare2026: Math.round(weekendShare * 100),
    eventsSeen2026: y2026.length,
  };
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthName(idx) {
  return MONTH_NAMES[idx] || "—";
}

/** Rule-based superlatives. Pure function of the stats — no invented data. */
export function deriveSuperlatives(stats) {
  const awards = [];
  if (stats.stars >= 100) awards.push({ title: "Star Collector", text: `${stats.stars} stars on your public repos this year.` });
  else if (stats.stars >= 10) awards.push({ title: "Rising Star", text: `${stats.stars} stars and counting.` });
  if (stats.languages.length >= 5) awards.push({ title: "Polyglot", text: `${stats.languages.length} languages in your top five.` });
  else if (stats.languages.length >= 3) awards.push({ title: "Multilingual", text: `Fluent in ${stats.languages.map((l) => l.language).join(", ")}.` });
  if (stats.bestStreak2026 >= 14) awards.push({ title: "Streak Keeper", text: `${stats.bestStreak2026} days shipping in a row.` });
  else if (stats.bestStreak2026 >= 7) awards.push({ title: "Steady Shipper", text: `${stats.bestStreak2026}-day active streak.` });
  if (stats.nightShare2026 >= 35) awards.push({ title: "Night Owl", text: `${stats.nightShare2026}% of your 2026 activity happened after midnight.` });
  else if (stats.morningShare2026 >= 40) awards.push({ title: "Early Bird", text: `${stats.morningShare2026}% of your 2026 activity happened before noon.` });
  if (stats.weekendShare2026 >= 40 && stats.eventsSeen2026 >= 10) awards.push({ title: "Weekend Warrior", text: `${stats.weekendShare2026}% of your 2026 activity happened on weekends.` });
  if (stats.prs2026 >= 20) awards.push({ title: "PR Machine", text: `${stats.prs2026} pull requests opened in 2026.` });
  else if (stats.prs2026 >= 5) awards.push({ title: "Team Player", text: `${stats.prs2026} pull requests opened in 2026.` });
  if (stats.joinedYear === REVIEW_YEAR) awards.push({ title: "Fresh Face", text: "Joined GitHub in 2026 and already shipping." });
  if (stats.pushes2026 >= 100) awards.push({ title: "Push Machine", text: `${stats.pushes2026} pushes in 2026.` });
  if (awards.length === 0) {
    awards.push({ title: "Quiet Builder", text: "A calm year on public GitHub — the best work is not always the loudest." });
  }
  return awards.slice(0, 4);
}

/**
 * Deterministic template narrative. Used when the AI Gateway is unavailable,
 * and as the fallback inside the ai-story function. It only states numbers
 * that are in the stats object — it never invents.
 */
export function templateStory(stats) {
  const topLang = stats.languages[0] ? stats.languages[0].language : null;
  const topRepo = stats.topRepos[0] ? stats.topRepos[0].name : null;
  const parts = [];
  parts.push(
    `${stats.name} shipped through 2026 with ${stats.pushes2026} pushes in public activity, ` +
    `${stats.prs2026} pull requests opened, and ${stats.activeDays2026} active days.`
  );
  if (topLang) parts.push(` ${topLang} was the language of the year.`);
  if (topRepo) parts.push(` ${topRepo} led the way with ${stats.topRepos[0].stars} stars.`);
  if (stats.stars > 0) parts.push(` All together, the community gave ${stats.stars} stars to ${stats.name}'s public work.`);
  else parts.push(` A quiet year for stars — the work speaks for itself.`);
  return parts.join("");
}

/** Validate a gallery save payload. Returns { ok, error } or { ok: true, clean }. */
export function validateGalleryEntry(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid body." };
  const username = typeof body.username === "string" ? body.username.trim() : "";
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username)) {
    return { ok: false, error: "Invalid GitHub username." };
  }
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : username;
  const avatarUrl = typeof body.avatarUrl === "string" ? body.avatarUrl.trim() : "";
  if (avatarUrl && !/^https:\/\/avatars\.githubusercontent\.com\//.test(avatarUrl)) {
    return { ok: false, error: "Invalid avatar URL." };
  }
  const num = (v) => (Number.isFinite(v) && v >= 0 && v <= 100000000 ? Math.floor(v) : 0);
  const story = typeof body.story === "string" ? body.story.trim().slice(0, 600) : "";
  const topLanguage = typeof body.topLanguage === "string" ? body.topLanguage.trim().slice(0, 40) : "";
  return {
    ok: true,
    clean: {
      username,
      name,
      avatarUrl: avatarUrl || "",
      stars: num(body.stars),
      repos: num(body.repos),
      pushes2026: num(body.pushes2026),
      topLanguage,
      story,
    },
  };
}
