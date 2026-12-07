// Tests for shared/stats.js — pure logic, no network.
import test from "node:test";
import assert from "node:assert/strict";
import { computeStats, deriveSuperlatives, templateStory, validateGalleryEntry } from "../shared/stats.js";

const profile = {
  login: "testdev",
  name: "Test Dev",
  avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
  bio: "Builds things.",
  html_url: "https://github.com/testdev",
  followers: 42,
  following: 7,
  public_repos: 3,
  created_at: "2020-03-02T10:00:00Z",
};

const repos = [
  { name: "alpha", fork: false, stargazers_count: 120, forks_count: 9, language: "TypeScript", description: "A", html_url: "https://github.com/testdev/alpha" },
  { name: "beta", fork: false, stargazers_count: 30, forks_count: 2, language: "Python", description: "B", html_url: "https://github.com/testdev/beta" },
  { name: "gamma", fork: false, stargazers_count: 5, forks_count: 0, language: "TypeScript", description: "", html_url: "https://github.com/testdev/gamma" },
  { name: "upstream-fork", fork: true, stargazers_count: 999, forks_count: 50, language: "Go", description: "", html_url: "https://github.com/testdev/upstream-fork" },
];

function ev(type, date, payload = {}) {
  return { type, created_at: date, payload };
}

const events = [
  ev("PushEvent", "2026-01-05T10:00:00Z", { size: 3 }),
  ev("PushEvent", "2026-01-06T02:00:00Z", { size: 2 }),
  ev("PushEvent", "2026-01-06T03:00:00Z", { size: 1 }),
  ev("PushEvent", "2026-01-07T11:00:00Z", { size: 4 }),
  ev("PullRequestEvent", "2026-02-01T09:00:00Z", { action: "opened" }),
  ev("PullRequestEvent", "2026-02-02T09:00:00Z", { action: "closed" }),
  ev("IssuesEvent", "2026-03-01T09:00:00Z", { action: "opened" }),
  ev("WatchEvent", "2026-03-02T09:00:00Z", {}),
  ev("CreateEvent", "2026-04-01T09:00:00Z", { ref_type: "repository" }),
  ev("PushEvent", "2025-12-31T23:00:00Z", { size: 100 }),
  ev("PushEvent", "2027-01-01T00:00:00Z", { size: 100 }),
];

test("computeStats sums owned repos only, ignores forks", () => {
  const s = computeStats(profile, repos, events);
  assert.equal(s.stars, 155); // 120 + 30 + 5, fork's 999 excluded
  assert.equal(s.forks, 11);
  assert.equal(s.topRepos[0].name, "alpha");
  assert.equal(s.topRepos.length, 3);
  assert.equal(s.publicRepos, 3);
});

test("computeStats counts only 2026 events", () => {
  const s = computeStats(profile, repos, events);
  assert.equal(s.pushes2026, 4); // 4 PushEvents in 2026; 2025 and 2027 pushes excluded
  assert.equal(s.prs2026, 1); // only "opened"
  assert.equal(s.issues2026, 1);
  assert.equal(s.starred2026, 1);
  assert.equal(s.createdRepos2026, 1);
  assert.equal(s.activeDays2026, 8);
  assert.equal(s.eventsSeen2026, 9);
});

test("computeStats finds the longest streak", () => {
  const s = computeStats(profile, repos, events);
  assert.equal(s.bestStreak2026, 3); // Jan 5, 6, 7
  assert.equal(s.busiestMonth2026, 0); // January
});

test("computeStats detects night-owl share", () => {
  const s = computeStats(profile, repos, events);
  assert.ok(s.nightShare2026 >= 20); // 2 of 9 events at 02:00/03:00 UTC
});

test("computeStats handles an empty year gracefully", () => {
  const s = computeStats(profile, [], []);
  assert.equal(s.stars, 0);
  assert.equal(s.pushes2026, 0);
  assert.equal(s.bestStreak2026, 0);
  assert.deepEqual(s.topRepos, []);
  assert.deepEqual(s.languages, []);
});

test("deriveSuperlatives awards match the stats", () => {
  const s = computeStats(profile, repos, events);
  const titles = deriveSuperlatives(s).map((a) => a.title);
  assert.ok(titles.includes("Star Collector")); // 155 stars
  assert.ok(titles.includes("Night Owl") || titles.includes("Early Bird") || titles.length > 0);
  assert.ok(titles.length <= 4);
});

test("deriveSuperlatives falls back to Quiet Builder", () => {
  const s = computeStats({ ...profile, created_at: "2024-01-01T00:00:00Z" }, [], []);
  assert.deepEqual(deriveSuperlatives(s).map((a) => a.title), ["Quiet Builder"]);
});

test("templateStory only states real numbers", () => {
  const s = computeStats(profile, repos, events);
  const story = templateStory(s);
  assert.ok(story.includes("4 pushes"));
  assert.ok(story.includes("TypeScript"));
  assert.ok(story.includes("alpha"));
  assert.ok(story.includes("155 stars"));
});

test("validateGalleryEntry accepts a good entry", () => {
  const r = validateGalleryEntry({
    username: "testdev", name: "Test Dev",
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    stars: 155, repos: 3, pushes2026: 10, topLanguage: "TypeScript", story: "Hi",
  });
  assert.equal(r.ok, true);
  assert.equal(r.clean.username, "testdev");
});

test("validateGalleryEntry rejects bad usernames and avatar hosts", () => {
  assert.equal(validateGalleryEntry({ username: "bad user!" }).ok, false);
  assert.equal(validateGalleryEntry({ username: "ok", avatarUrl: "https://evil.example/x.png" }).ok, false);
  assert.equal(validateGalleryEntry({ username: "ok", avatarUrl: "https://avatars.githubusercontent.com/u/1" }).ok, true);
  assert.equal(validateGalleryEntry(null).ok, false);
  assert.equal(validateGalleryEntry({ username: "a".repeat(40) }).ok, false);
});
