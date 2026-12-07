// POST /api/ai-story — writes a short 2026 narrative from GitHub stats.
// Uses Netlify AI Gateway: the OpenAI SDK is instantiated with no args and the
// gateway injects the credentials at runtime. If the gateway is not configured
// (no production deploy yet, AI not enabled, credits exhausted, model error),
// the function falls back to a deterministic template story built only from
// the real numbers in the request. It never invents stats.
import OpenAI from "openai";
import { templateStory } from "../../shared/stats.js";

const MAX_BODY_BYTES = 8192;

function pickStats(raw) {
  if (!raw || typeof raw !== "object") return null;
  const num = (v) => (Number.isFinite(v) ? Math.floor(v) : 0);
  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
  return {
    username: str(raw.username, 39),
    name: str(raw.name, 80),
    stars: num(raw.stars),
    forks: num(raw.forks),
    publicRepos: num(raw.publicRepos),
    followers: num(raw.followers),
    pushes2026: num(raw.pushes2026),
    prs2026: num(raw.prs2026),
    issues2026: num(raw.issues2026),
    activeDays2026: num(raw.activeDays2026),
    bestStreak2026: num(raw.bestStreak2026),
    busiestMonth2026: num(raw.busiestMonth2026),
    nightShare2026: num(raw.nightShare2026),
    languages: Array.isArray(raw.languages)
      ? raw.languages.slice(0, 5).map((l) => ({ language: str(l.language, 40), count: num(l.count) }))
      : [],
    topRepos: Array.isArray(raw.topRepos)
      ? raw.topRepos.slice(0, 3).map((r) => ({ name: str(r.name, 100), stars: num(r.stars) }))
      : [],
  };
}

function fallback(stats) {
  return { story: templateStory(stats), source: "template" };
}

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }
  let body;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ error: "Body too large." }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const stats = pickStats(body && body.stats);
  if (!stats || !stats.username) {
    return Response.json({ error: "Missing stats." }, { status: 400 });
  }

  // Gateway not configured (local dev before first production deploy, AI not
  // enabled, or credits exhausted): the injected key is absent.
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(fallback(stats));
  }

  const prompt =
    `Write a fun 2-3 sentence year-in-review narrative for GitHub user ${stats.name} (@${stats.username}) for 2026, ` +
    `using ONLY these verified numbers: ${stats.pushes2026} pushes in public activity, ${stats.prs2026} pull requests opened, ` +
    `${stats.issues2026} issues opened, ${stats.activeDays2026} active days, best streak ${stats.bestStreak2026} days, ` +
    `${stats.stars} stars received, ${stats.publicRepos} public repos, ${stats.followers} followers. ` +
    `Top language: ${stats.languages[0] ? stats.languages[0].language : "unknown"}. ` +
    `Top repo: ${stats.topRepos[0] ? `${stats.topRepos[0].name} (${stats.topRepos[0].stars} stars)` : "none"}. ` +
    `Do not invent any other numbers. Playful tone, second person, no emojis, no hashtags.`;

  try {
    const openai = new OpenAI();
    const done = await Promise.race([
      openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You write short, warm year-in-review stories for developers. Never invent numbers." },
          { role: "user", content: prompt },
        ],
        max_tokens: 220,
        temperature: 0.8,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 25000)),
    ]);
    const story = done && done.choices && done.choices[0] && done.choices[0].message
      ? String(done.choices[0].message.content || "").trim()
      : "";
    if (!story) return Response.json(fallback(stats));
    return Response.json({ story: story.slice(0, 1200), source: "ai" });
  } catch {
    return Response.json(fallback(stats));
  }
};

export const config = { path: "/api/ai-story", method: "POST" };
