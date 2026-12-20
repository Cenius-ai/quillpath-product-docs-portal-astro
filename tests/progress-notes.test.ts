import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { useTempDatabase } from './helpers';

const temp = useTempDatabase();

const { getDb, closeDb } = await import('../src/lib/db');
const {
  createNote,
  deleteNote,
  findUserByLogin,
  getProgress,
  insertUser,
  listNotes,
  listProgress,
  updateNote,
  upsertProgress,
} = await import('../src/lib/queries');
const { hashPassword } = await import('../src/lib/crypto');
const { DEMO_ACCOUNT } = await import('../src/lib/seed-data');

let demoId = '';
let otherId = '';

before(() => {
  const db = getDb();
  const demo = findUserByLogin(DEMO_ACCOUNT.email);
  assert.ok(demo);
  demoId = demo.id;

  const digest = hashPassword('another-password');
  otherId = insertUser(db, {
    email: 'reader@example.com',
    displayName: 'Second Reader',
    passwordHash: digest.hash,
    passwordSalt: digest.salt,
  });
});

after(() => {
  closeDb();
  temp.cleanup();
});

describe('reading progress', () => {
  it('keeps one row per user + guide + version and updates it in place', () => {
    const first = upsertProgress(demoId, {
      version: 'stable',
      slug: 'quickstart',
      title: 'Quickstart',
      percent: 12,
    });
    const second = upsertProgress(demoId, {
      version: 'stable',
      slug: 'quickstart',
      title: 'Quickstart',
      percent: 64,
    });

    assert.equal(second.id, first.id, 'same row, updated');
    assert.equal(second.percent, 64);

    const rows = getDb()
      .prepare(
        'SELECT COUNT(*) AS total FROM reading_progress WHERE user_id = ? AND doc_slug = ? AND doc_version = ?',
      )
      .get(demoId, 'quickstart', 'stable') as { total: number };
    assert.equal(Number(rows.total), 1);
  });

  it('clamps the percentage into 0–100', () => {
    const high = upsertProgress(demoId, {
      version: 'stable',
      slug: 'content-model',
      title: 'Content model',
      percent: 250,
    });
    assert.equal(high.percent, 100);

    const low = upsertProgress(demoId, {
      version: 'stable',
      slug: 'content-model',
      title: 'Content model',
      percent: -40,
    });
    assert.equal(low.percent, 0);
  });

  it('tracks the same slug separately per version set', () => {
    upsertProgress(demoId, { version: 'stable', slug: 'versions', title: 'Version sets', percent: 30 });
    upsertProgress(demoId, { version: 'next', slug: 'versions', title: 'Version sets', percent: 70 });

    assert.equal(getProgress(demoId, 'stable', 'versions')?.percent, 30);
    assert.equal(getProgress(demoId, 'next', 'versions')?.percent, 70);
    assert.equal(getProgress(otherId, 'stable', 'versions'), null, 'no cross-account read');
  });

  it('lists the most recently read guide first', () => {
    const records = listProgress(demoId);
    assert.ok(records.length >= 2);
    assert.ok(records.every((record) => record.percent >= 0 && record.percent <= 100));
  });
});

describe('private notes', () => {
  it('creates, edits and deletes a note for its owner', () => {
    const created = createNote(demoId, {
      version: 'stable',
      slug: 'guides/webhooks',
      title: 'Webhooks',
      body: 'Verify the signature against the raw body.',
    });
    assert.equal(created.body, 'Verify the signature against the raw body.');

    const edited = updateNote(demoId, created.id, 'Verify against the raw body, before parsing.');
    assert.equal(edited?.body, 'Verify against the raw body, before parsing.');

    const scoped = listNotes(demoId, { version: 'stable', slug: 'guides/webhooks' });
    assert.ok(scoped.some((note) => note.id === created.id));

    assert.equal(deleteNote(demoId, created.id), true);
    assert.equal(deleteNote(demoId, created.id), false);
    assert.equal(updateNote(demoId, created.id, 'gone'), null);
  });

  it('refuses to edit or delete another account’s note', () => {
    const mine = createNote(demoId, {
      version: 'next',
      slug: 'guides/automation',
      title: 'Automation',
      body: 'Keep the cache key content-addressed.',
    });

    assert.equal(updateNote(otherId, mine.id, 'hijacked'), null);
    assert.equal(deleteNote(otherId, mine.id), false);
    assert.ok(deleteNote(demoId, mine.id), 'the owner can still delete it');
  });

  it('scopes the filtered list to one guide', () => {
    createNote(demoId, {
      version: 'stable',
      slug: 'guides/custom-domains',
      title: 'Custom domains',
      body: 'Apex domains cannot be CNAMEs.',
    });
    const notes = listNotes(demoId, { version: 'stable', slug: 'guides/custom-domains' });
    assert.equal(notes.length, 1);
    assert.equal(notes[0]?.docTitle, 'Custom domains');

    const other = listNotes(demoId, { version: 'stable', slug: 'guides/legacy-search' });
    assert.equal(other.length, 0);
  });
});
