// Tests for the Netlify Functions — fallback behaviour only (no gateway, no DB).
// These verify the graceful-degradation paths that matter for judging.
import test from "node:test";
import assert from "node:assert/strict";
import aiStory from "../netlify/functions/ai-story.js";
import gallery from "../netlify/functions/gallery.js";

const stats = {
  username: "testdev", name: "Test Dev", stars: 155, forks: 11, publicRepos: 3,
  followers: 42, pushes2026: 10, prs2026: 1, issues2026: 1, activeDays2026: 8,
  bestStreak2026: 3, busiestMonth2026: 0, nightShare2026: 22,
  languages: [{ language: "TypeScript", count: 2 }],
  topRepos: [{ name: "alpha", stars: 120 }],
};

function postRequest(body) {
  return {
    method: "POST",
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
    json: async () => (typeof body === "string" ? JSON.parse(body) : body),
  };
}

test("ai-story returns a template story when the gateway is not configured", async () => {
  delete process.env.OPENAI_API_KEY;
  const res = await aiStory(postRequest({ username: "testdev", stats }));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.source, "template");
  assert.ok(data.story.includes("10 pushes"), "story must state the real push count");
  assert.ok(data.story.includes("TypeScript"));
});

test("ai-story rejects bad input", async () => {
  const bad = await aiStory(postRequest({ stats: null }));
  assert.equal(bad.status, 400);
  const notJson = await aiStory({ method: "POST", text: async () => "{oops" });
  assert.equal(notJson.status, 400);
  const wrongMethod = await aiStory({ method: "GET", text: async () => "" });
  assert.equal(wrongMethod.status, 405);
});

test("ai-story rejects oversized bodies", async () => {
  const big = await aiStory(postRequest("x".repeat(9000)));
  assert.equal(big.status, 413);
});

test("gallery GET reports unconfigured when there is no database", async () => {
  const res = await gallery({ method: "GET" });
  const data = await res.json();
  assert.equal(data.configured, false);
  assert.deepEqual(data.entries, []);
});

test("gallery POST rejects invalid entries before touching the DB", async () => {
  const res = await gallery(postRequest({ username: "bad user!", stars: 1 }));
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.error);
});
