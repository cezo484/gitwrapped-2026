// Direct Netlify-function handler test (no netlify dev needed).
// Invokes the exported handlers with mock Requests, the way the Netlify
// runtime would. Run: node tests/functions-direct.test.mjs (or via npm test).
import assert from "node:assert/strict";
import aiStory from "../netlify/functions/ai-story.js";
import gallery from "../netlify/functions/gallery.js";

const stats = {
  username: "cezo484", name: "cezo484", stars: 2, forks: 1, publicRepos: 67,
  followers: 5, pushes2026: 134, prs2026: 3, issues2026: 7, activeDays2026: 19,
  bestStreak2026: 12, busiestMonth2026: 10, nightShare2026: 10,
  languages: [{ language: "JavaScript", count: 18 }],
  topRepos: [{ name: "safesend", stars: 1 }],
};
const post = (path, body, raw = false) => new Request("http://localhost" + path, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: raw ? body : JSON.stringify(body),
});
let pass = 0, fail = 0;
const check = async (name, fn) => {
  try { await fn(); pass++; console.log("PASS  " + name); }
  catch (e) { fail++; console.log("FAIL  " + name + " — " + (e && e.message ? e.message : e)); }
};

// --- ai-story ---
await check("ai-story: no OPENAI_API_KEY -> template fallback (source=template, real numbers)", async () => {
  assert.equal(process.env.OPENAI_API_KEY, undefined);
  const res = await aiStory(post("/api/ai-story", { stats }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.source, "template");
  assert.match(data.story, /134 pushes/);
  assert.match(data.story, /3 pull requests/);
});
await check("ai-story: GET -> 405", async () => {
  const res = await aiStory(new Request("http://localhost/api/ai-story", { method: "GET" }));
  assert.equal(res.status, 405);
});
await check("ai-story: invalid JSON -> 400", async () => {
  const res = await aiStory(post("/api/ai-story", "{not json", true));
  assert.equal(res.status, 400);
});
await check("ai-story: missing stats -> 400", async () => {
  const res = await aiStory(post("/api/ai-story", {}));
  assert.equal(res.status, 400);
});
await check("ai-story: oversized body -> 413", async () => {
  const res = await aiStory(post("/api/ai-story", "x".repeat(9000), true));
  assert.equal(res.status, 413);
});
await check("ai-story: OPENAI_API_KEY set but unreachable -> still template fallback (no crash)", async () => {
  process.env.OPENAI_API_KEY = "sk-test-invalid-key";
  const res = await aiStory(post("/api/ai-story", { stats }));
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.source, "template");
  delete process.env.OPENAI_API_KEY;
});

// --- gallery (no database in this environment -> configured:false) ---
await check("gallery: GET with no database -> {configured:false}", async () => {
  const res = await gallery(new Request("http://localhost/api/gallery", { method: "GET" }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.configured, false);
  assert.deepEqual(data.entries, []);
});
await check("gallery: POST invalid entry -> 400 (validation runs before DB)", async () => {
  const res = await gallery(post("/api/gallery", { username: "BAD USER!" }));
  assert.equal(res.status, 400);
});
await check("gallery: POST valid entry with no database -> {configured:false} (not a crash)", async () => {
  const res = await gallery(post("/api/gallery", {
    username: "cezo484", name: "cezo484", avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    stars: 2, repos: 67, pushes2026: 134, topLanguage: "JavaScript", story: "Test story.",
  }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.configured, false);
});
await check("gallery: DELETE -> 405", async () => {
  const res = await gallery(new Request("http://localhost/api/gallery", { method: "DELETE" }));
  assert.equal(res.status, 405);
});

console.log(`\n== direct function tests: ${pass} passed, ${fail} failed ==`);
process.exit(fail ? 1 : 0);
