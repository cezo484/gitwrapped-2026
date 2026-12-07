CREATE TABLE IF NOT EXISTS gallery_entries (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  stars INT NOT NULL DEFAULT 0,
  repos INT NOT NULL DEFAULT 0,
  pushes_2026 INT NOT NULL DEFAULT 0,
  top_language TEXT,
  story TEXT,
  generated_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (username, generated_date)
);

CREATE INDEX IF NOT EXISTS gallery_entries_created_at_idx
  ON gallery_entries (created_at DESC);
