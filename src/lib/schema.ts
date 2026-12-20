/**
 * The whole persisted schema, applied on every boot. Every statement is
 * `IF NOT EXISTS`, so bootstrapping an existing database is a no-op.
 *
 * Constraints are part of the design, not decoration: the CHECK on doc_version
 * keeps forged versions out of the tables, the percent CHECK keeps progress in
 * range, and the UNIQUE keys make bookmark/progress writes duplicate-safe.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS ix_sessions_expiry ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doc_version TEXT NOT NULL CHECK (doc_version IN ('stable', 'next')),
  doc_slug TEXT NOT NULL,
  doc_title TEXT NOT NULL,
  section_title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, doc_version, doc_slug)
);
CREATE INDEX IF NOT EXISTS ix_bookmarks_user ON bookmarks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS reading_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doc_version TEXT NOT NULL CHECK (doc_version IN ('stable', 'next')),
  doc_slug TEXT NOT NULL,
  doc_title TEXT NOT NULL,
  percent INTEGER NOT NULL CHECK (percent >= 0 AND percent <= 100),
  last_read_at TEXT NOT NULL,
  UNIQUE (user_id, doc_version, doc_slug)
);
CREATE INDEX IF NOT EXISTS ix_progress_user ON reading_progress(user_id, last_read_at DESC);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doc_version TEXT NOT NULL CHECK (doc_version IN ('stable', 'next')),
  doc_slug TEXT NOT NULL,
  doc_title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_notes_user ON notes(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
