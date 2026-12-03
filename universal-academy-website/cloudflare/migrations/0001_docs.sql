-- Demo runtime data on Cloudflare: one row per former web/data/ file (see src/lib/kv-json.ts).
CREATE TABLE IF NOT EXISTS docs (
  name TEXT PRIMARY KEY,      -- e.g. 'teacher.json', 'uploads/f123abc'
  body BLOB NOT NULL,         -- JSON text or raw file bytes (uploads are capped at 900 KB; D1 rows max 2 MB)
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
