// GitWrapped 2026 — browser app.
// Public GitHub data only. No login. Token (if given) lives in memory only.
import { computeStats, deriveSuperlatives, templateStory, monthName, REVIEW_YEAR } from "./shared/stats.js";

const API = "https://api.github.com";
const $ = (id) => document.getElementById(id);

const form = $("generator");
const usernameInput = $("username");
const tokenInput = $("ghToken");
const generateBtn = $("generateBtn");
const statusEl = $("status");
const resultsEl = $("results");
const profileCardEl = $("profileCard");
const slideEl = $("slide");
const dotsEl = $("dots");
const shareStatusEl = $("shareStatus");
const galleryGridEl = $("galleryGrid");
const galleryStatusEl = $("galleryStatus");

let currentStats = null;
let currentStory = "";
let currentStorySource = "";
let slides = [];
let slideIndex = 0;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function setStatus(msg, kind = "") {
  statusEl.textContent = msg;
  statusEl.className = "status" + (kind ? " " + kind : "");
}

function ghHeaders() {
  const h = { Accept: "application/vnd.github+json" };
  const token = tokenInput.value.trim();
  if (token) h.Authorization = "Bearer " + token;
  return h;
}

async function ghFetch(url) {
  const res = await fetch(url, { headers: ghHeaders() });
  const remaining = res.headers.get("x-ratelimit-remaining");
  const reset = res.headers.get("x-ratelimit-reset");
  if (res.status === 404) throw new Error("not-found");
  if (res.status === 403) {
    const when = reset ? new Date(Number(reset) * 1000).toLocaleTimeString() : "soon";
    throw new Error(`rate-limit:${when}:${remaining ?? "?"}`);
  }
  if (!res.ok) throw new Error(`github-${res.status}`);
  return res.json();
}

async function collectStats(username) {
  const profile = await ghFetch(`${API}/users/${encodeURIComponent(username)}`);
  const repos = await ghFetch(`${API}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`);
  const events = [];
  for (const page of [1, 2]) {
    const batch = await ghFetch(`${API}/users/${encodeURIComponent(username)}/events/public?per_page=100&page=${page}`);
    events.push(...batch);
    if (batch.length < 100) break;
  }
  return computeStats(profile, repos, events);
}

async function fetchStory(stats) {
  try {
    const res = await fetch("/api/ai-story", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: stats.username, stats }),
    });
    if (!res.ok) throw new Error("ai-story-" + res.status);
    const data = await res.json();
    if (typeof data.story === "string" && data.story.trim()) {
      return { story: data.story.trim(), source: data.source === "ai" ? "ai" : "template" };
    }
    throw new Error("ai-story-empty");
  } catch {
    return { story: templateStory(stats), source: "template" };
  }
}

function buildSlides(stats, story, storySource) {
  const pubNote = "From your public GitHub activity in 2026 — counts come from your most recent 200 public events, so they are a lower bound, not an exact yearly total.";
  const slidesArr = [
    {
      eyebrow: "Your 2026 at a glance",
      title: `${esc(stats.name)}'s year in code`,
      html: `<div class="num-grid">
        <div class="num-cell"><b>${stats.stars}</b><span>stars received</span></div>
        <div class="num-cell"><b>${stats.publicRepos}</b><span>public repos</span></div>
        <div class="num-cell"><b>${stats.followers}</b><span>followers</span></div>
        <div class="num-cell"><b>${stats.forks}</b><span>forks of your work</span></div>
      </div>
      <p class="note">Stars and forks are counted across your first 100 public repos.</p>`,
    },
    {
      eyebrow: `Public activity · ${REVIEW_YEAR}`,
      title: `${stats.pushes2026} pushes`,
      html: `<div class="num-grid">
        <div class="num-cell"><b>${stats.pushes2026}</b><span>pushes</span></div>
        <div class="num-cell"><b>${stats.prs2026}</b><span>pull requests opened</span></div>
        <div class="num-cell"><b>${stats.issues2026}</b><span>issues opened</span></div>
        <div class="num-cell"><b>${stats.activeDays2026}</b><span>active days</span></div>
        <div class="num-cell"><b>${stats.bestStreak2026}</b><span>longest streak (days)</span></div>
        <div class="num-cell"><b>${esc(monthName(stats.busiestMonth2026))}</b><span>busiest month</span></div>
      </div>
      <p class="note">${pubNote}</p>`,
    },
    {
      eyebrow: "Languages of the year",
      title: stats.languages.length ? `Mostly ${esc(stats.languages[0].language)}` : "No language signal yet",
      html: stats.languages.length
        ? stats.languages.map((l) => {
            const pct = Math.round((l.count / Math.max(1, stats.languages.reduce((a, x) => a + x.count, 0))) * 100);
            return `<div class="bar-row"><span>${esc(l.language)}</span><div class="bar"><i style="width:${pct}%"></i></div><span>${l.count}</span></div>`;
          }).join("") + `<p class="note">Share of your top languages across your public repos.</p>`
        : `<p>Your public repos do not expose a primary language yet.</p>`,
    },
    {
      eyebrow: "Top repos by stars",
      title: stats.topRepos.length ? "The crowd favourites" : "No starred repos yet",
      html: stats.topRepos.length
        ? `<ul class="repo-list">${stats.topRepos.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a><p>${esc(r.description || "No description.")}</p><p>★ ${r.stars} · Forks ${r.forks}${r.language ? " · " + esc(r.language) : ""}</p></li>`).join("")}</ul>`
        : `<p>Nothing starred yet — 2026 was a building year.</p>`,
    },
    {
      eyebrow: "Superlatives",
      title: "Your 2026 awards",
      html: `<div class="award-grid">${deriveSuperlatives(stats).map((a) => `<div class="award"><b>${esc(a.title)}</b><span>${esc(a.text)}</span></div>`).join("")}</div>`,
    },
    {
      eyebrow: "The story of your year",
      title: "Written about your 2026",
      html: `<p class="story-text">${esc(story)}</p>
        <span class="story-tag">${storySource === "ai" ? "Written by AI through Netlify AI Gateway" : "Template story from your real numbers (AI Gateway unavailable)"}</span>`,
    },
  ];
  return slidesArr;
}

function renderSlide(i) {
  slideIndex = (i + slides.length) % slides.length;
  const s = slides[slideIndex];
  slideEl.innerHTML = `<p class="eyebrow">${s.eyebrow}</p><h3>${s.title}</h3>${s.html}`;
  dotsEl.innerHTML = slides.map((_, idx) =>
    `<button type="button" role="tab" aria-label="Slide ${idx + 1}" aria-selected="${idx === slideIndex}" data-i="${idx}"></button>`
  ).join("");
  dotsEl.querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => renderSlide(Number(b.dataset.i)))
  );
}

function renderProfile(stats) {
  const joined = stats.joinedYear ? `Joined GitHub in ${stats.joinedYear}` : "";
  const initial = esc((stats.name || stats.username || "?").slice(0, 1).toUpperCase());
  // Initials sit behind the avatar: if the avatar image fails to load
  // (offline host, blocked avatar CDN), the initials show instead of an
  // empty circle.
  const avatar = stats.avatarUrl
    ? `<div class="avatar-wrap"><span aria-hidden="true">${initial}</span><img src="${esc(stats.avatarUrl)}" alt="Avatar of ${esc(stats.username)}" referrerpolicy="no-referrer" onerror="this.remove()"></div>`
    : `<div class="avatar-wrap"><span aria-hidden="true">${initial}</span></div>`;
  profileCardEl.innerHTML = `
    ${avatar}
    <div>
      <h2>${esc(stats.name)}</h2>
      <p><a href="${esc(stats.profileUrl)}" target="_blank" rel="noopener">@${esc(stats.username)}</a></p>
      ${stats.bio ? `<p>${esc(stats.bio)}</p>` : ""}
      <p class="meta">${esc(joined)} · ${stats.following} following</p>
    </div>`;
}

// --- Share card (canvas 1080x1350) ---
function loadAvatar(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    let done = false;
    const finish = (img) => { if (!done) { done = true; resolve(img); } };
    // A slow or blocked avatar host must not stall the post-generate scroll:
    // give up after 4s and draw initials instead.
    setTimeout(() => finish(null), 4000);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

async function drawShareCard() {
  const canvas = $("shareCanvas");
  const ctx = canvas.getContext("2d");
  const W = 1080, H = 1350;
  const s = currentStats;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#2a1454");
  grad.addColorStop(0.55, "#7c3aed");
  grad.addColorStop(1, "#d946ef");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath(); ctx.arc(880, 180, 260, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(120, 1150, 300, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#fbbf24";
  ctx.font = "700 34px Arial, sans-serif";
  ctx.fillText("GITWRAPPED  ·  2026", 70, 90);

  const avatar = await loadAvatar(s.avatarUrl);
  ctx.save();
  ctx.beginPath(); ctx.arc(190, 250, 90, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
  if (avatar) ctx.drawImage(avatar, 100, 160, 180, 180);
  else {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(100, 160, 180, 180);
    ctx.fillStyle = "#160a2e";
    ctx.font = "800 84px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.name.slice(0, 1).toUpperCase(), 190, 275);
    ctx.textAlign = "left";
  }
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 64px Arial, sans-serif";
  ctx.fillText(s.name.slice(0, 18), 320, 240);
  ctx.fillStyle = "#e9d5ff";
  ctx.font = "400 36px Arial, sans-serif";
  ctx.fillText("@" + s.username.slice(0, 30), 320, 295);

  const rows = [
    [String(s.stars), "stars received"],
    [String(s.pushes2026), "pushes in public activity"],
    [String(s.activeDays2026), "active days"],
    [String(s.prs2026), "pull requests opened"],
  ];
  let y = 470;
  for (const [num, label] of rows) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 92px Arial, sans-serif";
    ctx.fillText(num, 70, y);
    ctx.fillStyle = "#e9d5ff";
    ctx.font = "400 34px Arial, sans-serif";
    ctx.fillText(label, 70, y + 52);
    y += 190;
  }

  const lang = s.languages[0] ? s.languages[0].language : "—";
  const awards = deriveSuperlatives(s).slice(0, 2).map((a) => a.title).join("  ·  ");
  ctx.fillStyle = "#fbbf24";
  ctx.font = "700 38px Arial, sans-serif";
  ctx.fillText("Top language: " + lang, 70, y + 10);
  ctx.fillStyle = "#ffffff";
  ctx.font = "400 32px Arial, sans-serif";
  ctx.fillText(awards.slice(0, 60), 70, y + 62);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "400 28px Arial, sans-serif";
  ctx.fillText("gitwrapped · public GitHub data · 2026", 70, H - 60);
}

function downloadCard() {
  const canvas = $("shareCanvas");
  canvas.toBlob((blob) => {
    if (!blob) { shareStatusEl.textContent = "Could not render the card in this browser."; return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gitwrapped-2026-${currentStats.username}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    shareStatusEl.textContent = "Card downloaded.";
    shareStatusEl.className = "status ok";
  }, "image/png");
}

async function copyLink() {
  const url = `${location.origin}${location.pathname}?u=${encodeURIComponent(currentStats.username)}`;
  try {
    await navigator.clipboard.writeText(url);
    shareStatusEl.textContent = "Link copied: " + url;
    shareStatusEl.className = "status ok";
  } catch {
    shareStatusEl.textContent = "Copy failed — your link: " + url;
  }
}

async function saveToGallery() {
  shareStatusEl.textContent = "Saving to the gallery…";
  try {
    const res = await fetch("/api/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: currentStats.username,
        name: currentStats.name,
        avatarUrl: currentStats.avatarUrl,
        stars: currentStats.stars,
        repos: currentStats.publicRepos,
        pushes2026: currentStats.pushes2026,
        topLanguage: currentStats.languages[0] ? currentStats.languages[0].language : "",
        story: currentStory.slice(0, 600),
      }),
    });
    let data = {};
    try { data = await res.json(); } catch { data = {}; }
    // No function route at all (404/501 on a static preview or a deploy
    // without functions) means the gallery is not set up — say so plainly
    // instead of "try again", which would never help.
    if (data.configured === false || res.status === 404 || res.status === 501) {
      shareStatusEl.textContent = "Gallery is not set up on this deploy yet — your Wrapped still works, it just cannot be saved.";
      return;
    }
    if (!res.ok) throw new Error("gallery-" + res.status);
    shareStatusEl.textContent = "Saved to the public gallery.";
    shareStatusEl.className = "status ok";
    loadGallery();
  } catch {
    shareStatusEl.textContent = "Could not save right now. Try again in a moment.";
  }
}

async function loadGallery() {
  try {
    const res = await fetch("/api/gallery");
    if (!res.ok) throw new Error("gallery-" + res.status);
    const data = await res.json();
    if (data.configured === false || !Array.isArray(data.entries) || data.entries.length === 0) {
      galleryGridEl.innerHTML = "";
      galleryStatusEl.textContent = data.configured === false
        ? "The community gallery activates once the site's database is provisioned on Netlify."
        : "No Wrapped cards saved yet — be the first.";
      return;
    }
    galleryStatusEl.textContent = "";
    galleryGridEl.innerHTML = data.entries.map((e) => `
      <article class="gallery-card">
        ${e.avatar_url ? `<img src="${esc(e.avatar_url)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}
        <h3>${esc(e.display_name || e.username)}</h3>
        <p>@${esc(e.username)}</p>
        <p class="gstats">★ ${Number(e.stars) || 0} stars · ${Number(e.pushes_2026) || 0} pushes · ${esc(e.top_language || "—")}</p>
        ${e.story ? `<p>${esc(e.story)}</p>` : ""}
      </article>`).join("");
  } catch {
    galleryStatusEl.textContent = "Gallery is unavailable right now.";
  }
}

async function generate(username) {
  username = (username || "").trim();
  if (!username) { setStatus("Type a GitHub username first.", "error"); return; }
  generateBtn.disabled = true;
  setStatus(`Wrapping ${username}'s 2026…`);
  resultsEl.hidden = true;
  try {
    const stats = await collectStats(username);
    setStatus("Stats ready — writing your story…");
    const { story, source } = await fetchStory(stats);
    currentStats = stats;
    currentStory = story;
    currentStorySource = source;
    slides = buildSlides(stats, story, source);
    renderProfile(stats);
    renderSlide(0);
    resultsEl.hidden = false;
    setStatus(`Done — ${stats.username}'s 2026, wrapped.`, "ok");
    const url = new URL(location.href);
    url.searchParams.set("u", stats.username);
    history.replaceState(null, "", url);
    // Scroll and re-enable now: the canvas/avatar work below is slow
    // (the avatar host can take seconds) and must not block the next
    // search. drawShareCard guards against stale stats itself, so an
    // overlapping generate cannot paint the wrong card.
    document.getElementById("results").scrollIntoView({ behavior: "smooth" });
    generateBtn.disabled = false;
    await drawShareCard();
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (msg === "not-found") setStatus(`No GitHub user named "${username}". Check the spelling and try again.`, "error");
    else if (msg.startsWith("rate-limit:")) {
      const [, when] = msg.split(":");
      setStatus(`GitHub API rate limit reached. It resets around ${when} — or add a token above and retry.`, "error");
    } else if (msg.startsWith("github-")) setStatus(`GitHub returned an error (${msg}). Try again in a moment.`, "error");
    else setStatus("Network error — check your connection and try again.", "error");
  } finally {
    generateBtn.disabled = false;
  }
}

form.addEventListener("submit", (e) => { e.preventDefault(); generate(usernameInput.value); });
$("sampleBtn").addEventListener("click", () => { usernameInput.value = "cezo484"; generate("cezo484"); });
$("prevBtn").addEventListener("click", () => renderSlide(slideIndex - 1));
$("nextBtn").addEventListener("click", () => renderSlide(slideIndex + 1));
document.addEventListener("keydown", (e) => {
  if (resultsEl.hidden) return;
  if (e.key === "ArrowRight") renderSlide(slideIndex + 1);
  if (e.key === "ArrowLeft") renderSlide(slideIndex - 1);
});
$("downloadBtn").addEventListener("click", downloadCard);
$("copyLinkBtn").addEventListener("click", copyLink);
$("saveGalleryBtn").addEventListener("click", saveToGallery);

let touchX = null;
slideEl.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
slideEl.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 40) renderSlide(slideIndex + (dx < 0 ? 1 : -1));
  touchX = null;
}, { passive: true });

loadGallery();
const params = new URLSearchParams(location.search);
const preset = params.get("u");
if (preset) {
  usernameInput.value = preset;
  generate(preset);
}
