import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Points the data layer at a throwaway SQLite file before any query runs.
 * Call this at the top of a test module: `db.ts` resolves the path lazily, so
 * setting the variable before the first `getDb()` is enough.
 */
export function useTempDatabase(): { directory: string; cleanup: () => void } {
  const directory = mkdtempSync(join(tmpdir(), 'quillpath-test-'));
  process.env.QUILLPATH_DB = join(directory, 'quillpath.db');
  return {
    directory,
    cleanup: () => {
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

export function readFrontmatter(markdown: string): Record<string, string> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  if (!match) return {};
  const fields: Record<string, string> = {};
  for (const line of (match[1] ?? '').split(/\r?\n/)) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line
      .slice(separator + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (key.length > 0) fields[key] = value;
  }
  return fields;
}
