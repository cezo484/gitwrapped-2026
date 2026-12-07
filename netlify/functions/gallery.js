// /api/gallery — public gallery of saved Wrapped cards (Netlify Database).
// GET  -> newest 24 entries, or { configured: false } when no database exists.
// POST -> save one entry per username per day (UNIQUE constraint enforces it).
// All input is validated (see shared/stats.js validateGalleryEntry) and only
// an allowlisted avatar host is accepted. Values are rendered with textContent
// / escaping on the client, never as raw HTML.
import { getDatabase } from "@netlify/database";
import { validateGalleryEntry } from "../../shared/stats.js";

function dbUnavailable() {
  return Response.json({ configured: false, entries: [] });
}

export default async (req) => {
  if (req.method === "POST") {
    // Validate before touching the database: invalid input is a 400 even
    // when no database is provisioned.
    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Invalid JSON." }, { status: 400 });
    }
    const check = validateGalleryEntry(body);
    if (!check.ok) return Response.json({ error: check.error }, { status: 400 });
    const c = check.clean;
    let db;
    try {
      db = getDatabase();
    } catch {
      return dbUnavailable();
    }
    try {
      await db.sql`
        INSERT INTO gallery_entries
          (username, display_name, avatar_url, stars, repos, pushes_2026, top_language, story)
        VALUES
          (${c.username}, ${c.name}, ${c.avatarUrl}, ${c.stars}, ${c.repos}, ${c.pushes2026}, ${c.topLanguage}, ${c.story})
        ON CONFLICT (username, generated_date) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          avatar_url = EXCLUDED.avatar_url,
          stars = EXCLUDED.stars,
          repos = EXCLUDED.repos,
          pushes_2026 = EXCLUDED.pushes_2026,
          top_language = EXCLUDED.top_language,
          story = EXCLUDED.story,
          created_at = NOW()`;
      return Response.json({ ok: true });
    } catch {
      return dbUnavailable();
    }
  }

  if (req.method === "GET") {
    let db;
    try {
      db = getDatabase();
    } catch {
      return dbUnavailable();
    }
    try {
      const rows = await db.sql`
        SELECT username, display_name, avatar_url, stars, pushes_2026, top_language, story, created_at
        FROM gallery_entries
        ORDER BY created_at DESC
        LIMIT 24`;
      return Response.json({ configured: true, entries: rows });
    } catch {
      return dbUnavailable();
    }
  }

  return Response.json({ error: "Method not allowed." }, { status: 405 });
};

export const config = { path: "/api/gallery" };
