import type Database from 'better-sqlite3';
import { getDb } from './db';
import { createId } from './crypto';
import type {
  Bookmark,
  DocVersion,
  Note,
  ProgressRecord,
  SessionUser,
  StoredUser,
} from './types';

/**
 * Every statement here is parameterised: user input never reaches SQL as text.
 * Every read and write of an owned row is scoped by `user_id` in the WHERE
 * clause, so a forged id from another account matches nothing.
 */

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
  created_at: string;
}

function toStoredUser(row: UserRow): StoredUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    createdAt: row.created_at,
  };
}

export function toSessionUser(user: StoredUser): SessionUser {
  return { id: user.id, email: user.email, displayName: user.displayName };
}

/* ------------------------------------------------------------------ users */

/**
 * Looks a user up by email address, case-insensitively. The local part of the
 * email (`cenius`) is also accepted as a sign-in identifier so the documented
 * demo username works as typed.
 */
export function findUserByLogin(identifier: string): StoredUser | null {
  const normalised = identifier.trim().toLowerCase();
  if (normalised.length === 0) return null;
  const row = getDb()
    .prepare(
      `SELECT * FROM users
        WHERE lower(email) = ?
           OR lower(substr(email, 1, instr(email, '@') - 1)) = ?
        LIMIT 1`,
    )
    .get(normalised, normalised) as UserRow | undefined;
  return row ? toStoredUser(row) : null;
}

export function insertUser(
  db: Database.Database,
  user: { id?: string; email: string; displayName: string; passwordHash: string; passwordSalt: string },
): string {
  const id = user.id ?? createId();
  db.prepare(
    `INSERT INTO users (id, email, display_name, password_hash, password_salt, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, user.email, user.displayName, user.passwordHash, user.passwordSalt, new Date().toISOString());
  return id;
}

/* --------------------------------------------------------------- sessions */

export function insertSession(userId: string, token: string, expiresAt: Date): void {
  getDb()
    .prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, expiresAt.toISOString(), new Date().toISOString());
}

/** Resolves a session token to its user, deleting the row when it has expired. */
export function resolveSessionUser(token: string): SessionUser | null {
  if (token.length === 0) return null;
  const row = getDb()
    .prepare(
      `SELECT u.id, u.email, u.display_name, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token = ?`,
    )
    .get(token) as
    | { id: string; email: string; display_name: string; expires_at: string }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    deleteSession(token);
    return null;
  }
  return { id: row.id, email: row.email, displayName: row.display_name };
}

export function deleteSession(token: string): void {
  getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

/* -------------------------------------------------------------- bookmarks */

interface BookmarkRow {
  id: string;
  user_id: string;
  doc_version: DocVersion;
  doc_slug: string;
  doc_title: string;
  section_title: string;
  created_at: string;
}

function toBookmark(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    userId: row.user_id,
    docVersion: row.doc_version,
    docSlug: row.doc_slug,
    docTitle: row.doc_title,
    sectionTitle: row.section_title,
    createdAt: row.created_at,
  };
}

export function listBookmarks(userId: string): Bookmark[] {
  const rows = getDb()
    .prepare('SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(userId) as unknown as BookmarkRow[];
  return rows.map(toBookmark);
}

export function getBookmark(userId: string, version: DocVersion, slug: string): Bookmark | null {
  const row = getDb()
    .prepare('SELECT * FROM bookmarks WHERE user_id = ? AND doc_version = ? AND doc_slug = ?')
    .get(userId, version, slug) as BookmarkRow | undefined;
  return row ? toBookmark(row) : null;
}

/** Duplicate-safe: the UNIQUE key makes a second write a no-op, not an error. */
export function createBookmark(
  userId: string,
  doc: { version: DocVersion; slug: string; title: string; section: string },
): Bookmark {
  const db = getDb();
  db.prepare(
    `INSERT INTO bookmarks (id, user_id, doc_version, doc_slug, doc_title, section_title, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, doc_version, doc_slug) DO NOTHING`,
  ).run(createId(), userId, doc.version, doc.slug, doc.title, doc.section, new Date().toISOString());

  const stored = getBookmark(userId, doc.version, doc.slug);
  if (!stored) {
    throw new Error('bookmark insert did not persist');
  }
  return stored;
}

export function deleteBookmark(userId: string, id: string): boolean {
  const result = getDb()
    .prepare('DELETE FROM bookmarks WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return Number(result.changes) > 0;
}

/* --------------------------------------------------------------- progress */

interface ProgressRow {
  id: string;
  user_id: string;
  doc_version: DocVersion;
  doc_slug: string;
  doc_title: string;
  percent: number;
  last_read_at: string;
}

function toProgress(row: ProgressRow): ProgressRecord {
  return {
    id: row.id,
    userId: row.user_id,
    docVersion: row.doc_version,
    docSlug: row.doc_slug,
    docTitle: row.doc_title,
    percent: row.percent,
    lastReadAt: row.last_read_at,
  };
}

export function listProgress(userId: string): ProgressRecord[] {
  const rows = getDb()
    .prepare('SELECT * FROM reading_progress WHERE user_id = ? ORDER BY last_read_at DESC, id DESC')
    .all(userId) as unknown as ProgressRow[];
  return rows.map(toProgress);
}

export function getProgress(userId: string, version: DocVersion, slug: string): ProgressRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM reading_progress WHERE user_id = ? AND doc_version = ? AND doc_slug = ?')
    .get(userId, version, slug) as ProgressRow | undefined;
  return row ? toProgress(row) : null;
}

/** One row per user+guide+version, updated in place. */
export function upsertProgress(
  userId: string,
  doc: { version: DocVersion; slug: string; title: string; percent: number },
): ProgressRecord {
  const percent = Math.max(0, Math.min(100, Math.round(doc.percent)));
  getDb()
    .prepare(
      `INSERT INTO reading_progress (id, user_id, doc_version, doc_slug, doc_title, percent, last_read_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, doc_version, doc_slug) DO UPDATE SET
         percent = excluded.percent,
         doc_title = excluded.doc_title,
         last_read_at = excluded.last_read_at`,
    )
    .run(createId(), userId, doc.version, doc.slug, doc.title, percent, new Date().toISOString());

  const stored = getProgress(userId, doc.version, doc.slug);
  if (!stored) {
    throw new Error('progress upsert did not persist');
  }
  return stored;
}

/* ------------------------------------------------------------------ notes */

interface NoteRow {
  id: string;
  user_id: string;
  doc_version: DocVersion;
  doc_slug: string;
  doc_title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    userId: row.user_id,
    docVersion: row.doc_version,
    docSlug: row.doc_slug,
    docTitle: row.doc_title,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listNotes(
  userId: string,
  filter?: { version: DocVersion; slug: string },
): Note[] {
  const db = getDb();
  if (filter) {
    const rows = db
      .prepare(
        `SELECT * FROM notes
          WHERE user_id = ? AND doc_version = ? AND doc_slug = ?
          ORDER BY updated_at ASC, id ASC`,
      )
      .all(userId, filter.version, filter.slug) as unknown as NoteRow[];
    return rows.map(toNote);
  }
  const rows = db
    .prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC, id DESC')
    .all(userId) as unknown as NoteRow[];
  return rows.map(toNote);
}

export function getNote(userId: string, id: string): Note | null {
  const row = getDb()
    .prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?')
    .get(id, userId) as NoteRow | undefined;
  return row ? toNote(row) : null;
}

export function createNote(
  userId: string,
  doc: { version: DocVersion; slug: string; title: string; body: string },
): Note {
  const id = createId();
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO notes (id, user_id, doc_version, doc_slug, doc_title, body, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, userId, doc.version, doc.slug, doc.title, doc.body, now, now);
  const stored = getNote(userId, id);
  if (!stored) {
    throw new Error('note insert did not persist');
  }
  return stored;
}

export function updateNote(userId: string, id: string, body: string): Note | null {
  const result = getDb()
    .prepare('UPDATE notes SET body = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .run(body, new Date().toISOString(), id, userId);
  if (Number(result.changes) === 0) return null;
  return getNote(userId, id);
}

export function deleteNote(userId: string, id: string): boolean {
  const result = getDb().prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, userId);
  return Number(result.changes) > 0;
}
