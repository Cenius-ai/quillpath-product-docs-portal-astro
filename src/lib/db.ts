import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { SCHEMA_SQL } from './schema';
import { seedDatabase } from './seed';

/**
 * Local SQLite persistence through better-sqlite3 — a single file beside the
 * project, created on demand, so a fresh clone with no `.env` and no `data/`
 * directory still boots into a working, seeded app.
 *
 * The same connection runs the idempotent schema bootstrap (every statement is
 * `CREATE ... IF NOT EXISTS`) and the guarded seed, then is reused for the
 * lifetime of the process.
 */

let connection: Database.Database | null = null;

export function databaseFile(): string {
  const configured = process.env.QUILLPATH_DB?.trim();
  return resolve(process.cwd(), configured && configured.length > 0 ? configured : 'data/quillpath.db');
}

export function getDb(): Database.Database {
  if (connection) return connection;

  const file = databaseFile();
  mkdirSync(dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA_SQL);
  seedDatabase(db);

  connection = db;
  return db;
}

export function closeDb(): void {
  connection?.close();
  connection = null;
}
