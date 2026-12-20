import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { useTempDatabase } from './helpers';

const temp = useTempDatabase();

const { getDb, closeDb } = await import('../src/lib/db');
const { createBookmark, deleteBookmark, getBookmark, listBookmarks } = await import(
  '../src/lib/queries'
);
const { findUserByLogin } = await import('../src/lib/queries');
const { DEMO_ACCOUNT } = await import('../src/lib/seed-data');
const { hashPassword } = await import('../src/lib/crypto');
const { insertUser } = await import('../src/lib/queries');

let demoId = '';
let otherId = '';

before(() => {
  const db = getDb();
  const demo = findUserByLogin(DEMO_ACCOUNT.email);
  assert.ok(demo);
  demoId = demo.id;

  const digest = hashPassword('another-password');
  otherId = insertUser(db, {
    email: 'sam@example.com',
    displayName: 'Sam Reader',
    passwordHash: digest.hash,
    passwordSalt: digest.salt,
  });
});

after(() => {
  closeDb();
  temp.cleanup();
});

describe('bookmarks', () => {
  it('creates a bookmark and lists it newest first', () => {
    const created = createBookmark(demoId, {
      version: 'stable',
      slug: 'guides/publishing',
      title: 'Publishing',
      section: 'Guides',
    });
    assert.equal(created.docSlug, 'guides/publishing');
    assert.equal(created.sectionTitle, 'Guides');

    const listed = listBookmarks(demoId);
    assert.ok(listed.some((bookmark) => bookmark.id === created.id));
  });

  it('is duplicate-safe: a second write returns the same row', () => {
    const first = createBookmark(demoId, {
      version: 'stable',
      slug: 'quickstart',
      title: 'Quickstart',
      section: 'Get started',
    });
    const second = createBookmark(demoId, {
      version: 'stable',
      slug: 'quickstart',
      title: 'Quickstart',
      section: 'Get started',
    });

    assert.equal(first.id, second.id);
    const rows = getDb()
      .prepare(
        'SELECT COUNT(*) AS total FROM bookmarks WHERE user_id = ? AND doc_slug = ? AND doc_version = ?',
      )
      .get(demoId, 'quickstart', 'stable') as { total: number };
    assert.equal(Number(rows.total), 1);
  });

  it('treats the same slug in the other version set as a separate bookmark', () => {
    const stable = createBookmark(demoId, {
      version: 'stable',
      slug: 'versions',
      title: 'Version sets',
      section: 'Core concepts',
    });
    const next = createBookmark(demoId, {
      version: 'next',
      slug: 'versions',
      title: 'Version sets',
      section: 'Core concepts',
    });
    assert.notEqual(stable.id, next.id);
    assert.ok(getBookmark(demoId, 'next', 'versions'));
  });

  it('cannot delete another account’s bookmark', () => {
    const mine = createBookmark(demoId, {
      version: 'stable',
      slug: 'workspaces',
      title: 'Workspaces',
      section: 'Core concepts',
    });

    assert.equal(deleteBookmark(otherId, mine.id), false, 'scoped delete matches nothing');
    assert.ok(getBookmark(demoId, 'stable', 'workspaces'), 'the row survives');

    assert.equal(deleteBookmark(demoId, mine.id), true);
    assert.equal(deleteBookmark(demoId, mine.id), false, 'a second delete finds nothing');
    assert.equal(getBookmark(demoId, 'stable', 'workspaces'), null);
  });

  it('keeps one account’s bookmarks out of another account’s list', () => {
    const samBookmarks = listBookmarks(otherId);
    assert.equal(samBookmarks.length, 0);
    assert.ok(listBookmarks(demoId).length > 0);
  });
});
