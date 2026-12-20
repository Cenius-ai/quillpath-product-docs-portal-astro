import type Database from 'better-sqlite3';
import { createId, hashPassword } from './crypto';
import { DEMO_ACCOUNT, SAMPLE_BOOKMARKS, SAMPLE_NOTES, SAMPLE_PROGRESS } from './seed-data';

const SEED_FLAG = 'seed:sample:v1';

/**
 * Idempotent seed. Runs on the normal boot path (see `db.ts`) and from
 * `scripts/seed.ts`, so a fresh clone has a working demo account even if the
 * install step never ran.
 *
 * - The demo account is created through the same hashPassword() the sign-in
 *   route verifies with, so the documented credential actually works.
 * - Sample records are inserted once, guarded by a flag row, so deleting them in
 *   the UI does not resurrect them on the next boot.
 */
export function seedDatabase(db: Database.Database): void {
  const createdAt = new Date().toISOString();

  const existing = db
    .prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
    .get(DEMO_ACCOUNT.email) as { id: string } | undefined;

  let userId = existing?.id;
  const createdUser = !userId;

  if (!userId) {
    userId = createId();
    const digest = hashPassword(DEMO_ACCOUNT.password);
    db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(userId, DEMO_ACCOUNT.email, DEMO_ACCOUNT.displayName, digest.hash, digest.salt, createdAt);
  }

  const flag = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(SEED_FLAG) as
    | { value: string }
    | undefined;

  if (flag) return;

  const insertBookmark = db.prepare(
    `INSERT INTO bookmarks (id, user_id, doc_version, doc_slug, doc_title, section_title, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, doc_version, doc_slug) DO NOTHING`,
  );
  const insertProgress = db.prepare(
    `INSERT INTO reading_progress (id, user_id, doc_version, doc_slug, doc_title, percent, last_read_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, doc_version, doc_slug) DO NOTHING`,
  );
  const noteExists = db.prepare(
    'SELECT id FROM notes WHERE user_id = ? AND doc_version = ? AND doc_slug = ? AND body = ?',
  );
  const insertNote = db.prepare(
    `INSERT INTO notes (id, user_id, doc_version, doc_slug, doc_title, body, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  let bookmarks = 0;
  let progress = 0;
  let notes = 0;

  // Bookmarks and progress are spaced out in time so "newest first" listings
  // have a visible order instead of three identical timestamps.
  SAMPLE_BOOKMARKS.forEach((entry, index) => {
    const at = new Date(Date.now() - (index + 1) * 3600 * 1000).toISOString();
    insertBookmark.run(
      createId(),
      userId,
      entry.version,
      entry.slug,
      entry.title,
      entry.section,
      at,
    );
    bookmarks += 1;
  });

  SAMPLE_PROGRESS.forEach((entry, index) => {
    const at = new Date(Date.now() - (index + 1) * 5 * 3600 * 1000).toISOString();
    insertProgress.run(
      createId(),
      userId,
      entry.version,
      entry.slug,
      entry.title,
      entry.percent,
      at,
    );
    progress += 1;
  });

  SAMPLE_NOTES.forEach((entry, index) => {
    const at = new Date(Date.now() - (index + 1) * 26 * 3600 * 1000).toISOString();
    if (noteExists.get(userId, entry.version, entry.slug, entry.body)) return;
    insertNote.run(
      createId(),
      userId,
      entry.version,
      entry.slug,
      entry.title,
      entry.body,
      at,
      at,
    );
    notes += 1;
  });

  db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run(SEED_FLAG, createdAt);

  if (createdUser) {
    console.log('seeded the demo account');
  }
  console.log(`seeded ${bookmarks} bookmarks, ${progress} progress records, ${notes} notes`);
}
