// Migration consistency test: the gallery function and the committed
// migration must agree on table + columns, or the gallery silently never
// works on deploy (the function would return { configured: false }).
// Naming follows the official docs: netlify/database/migrations/
// <number>_<slug>.sql, applied automatically on production deploys and
// deploy previews (docs.netlify.com/build/data-and-storage/netlify-database/migrations/).
import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIG_DIR = path.join(ROOT, "netlify/database/migrations");

function migrationFiles() {
  return fs.readdirSync(MIG_DIR).filter((f) => f.endsWith(".sql"));
}

test("migration directory has exactly one migration, named <number>_<slug>.sql", () => {
  const files = migrationFiles();
  assert.equal(files.length, 1, "expected exactly one migration, got: " + files.join(", "));
  assert.match(files[0], /^\d+_[a-z0-9_-]+\.sql$/, "name must match <number>_<slug>.sql");
});

test("migration creates gallery_entries with every column gallery.js uses", () => {
  const sql = migrationFiles().map((f) => fs.readFileSync(path.join(MIG_DIR, f), "utf8")).join("\n");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS gallery_entries/i);

  // Derive the column list from the function's INSERT so drift fails loudly.
  const fn = fs.readFileSync(path.join(ROOT, "netlify/functions/gallery.js"), "utf8");
  const insert = fn.match(/INSERT INTO gallery_entries\s*\(([^)]+)\)/s);
  assert.ok(insert, "could not find INSERT column list in gallery.js");
  const insertCols = insert[1].split(",").map((c) => c.trim());
  assert.ok(insertCols.length >= 8, "expected >= 8 inserted columns, got " + insertCols.length);
  for (const col of insertCols) {
    assert.match(sql, new RegExp(`\\b${col}\\b`, "i"), `migration is missing column used by gallery.js: ${col}`);
  }
  // SELECT columns (created_at is not inserted, it defaults to NOW()).
  for (const col of ["created_at", "generated_date"]) {
    assert.match(sql, new RegExp(`\\b${col}\\b`, "i"), `migration is missing column: ${col}`);
  }
  assert.match(sql, /UNIQUE\s*\(\s*username\s*,\s*generated_date\s*\)/i,
    "ON CONFLICT (username, generated_date) needs a matching UNIQUE constraint");
  assert.match(sql, /CREATE INDEX IF NOT EXISTS gallery_entries_created_at_idx/i);
});
