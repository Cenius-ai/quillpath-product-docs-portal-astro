/**
 * Seed entrypoint: `npm run seed`.
 *
 * Creates the schema if it is missing, makes sure the demo account exists
 * (hashed through the same scrypt path sign-in verifies with) and inserts the
 * sample bookmarks / progress / notes once. Safe to run repeatedly — every
 * insert is guarded — and it never starts the HTTP server.
 */
import { closeDb, databaseFile, getDb } from '../src/lib/db';
import { DEMO_ACCOUNT } from '../src/lib/seed-data';

const db = getDb();

function countRows(table: 'users' | 'bookmarks' | 'reading_progress' | 'notes'): number {
  const row = db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get() as { total: number };
  return Number(row.total);
}

const demo = db
  .prepare('SELECT id, display_name FROM users WHERE lower(email) = lower(?)')
  .get(DEMO_ACCOUNT.email) as { id: string; display_name: string } | undefined;

console.log('Quillpath seed');
console.log(`  database   ${databaseFile()}`);
console.log(`  users      ${countRows('users')}`);
console.log(`  bookmarks  ${countRows('bookmarks')}`);
console.log(`  progress   ${countRows('reading_progress')}`);
console.log(`  notes      ${countRows('notes')}`);
console.log(`  demo user  ${DEMO_ACCOUNT.email} (${demo ? 'present' : 'missing'})`);
console.log('  demo login is documented on the sign-in page and in README.md');

if (!demo) {
  console.error('Seed failed: the demo account was not created.');
  closeDb();
  process.exit(1);
}

closeDb();
