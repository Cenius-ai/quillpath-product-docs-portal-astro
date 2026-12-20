import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { useTempDatabase } from './helpers';

const temp = useTempDatabase();

const { hashPassword, verifyPassword, createSessionToken, SESSION_COOKIE } = await import(
  '../src/lib/crypto'
);
const { getDb, closeDb } = await import('../src/lib/db');
const {
  deleteSession,
  findUserByLogin,
  insertSession,
  resolveSessionUser,
} = await import('../src/lib/queries');
const { DEMO_ACCOUNT } = await import('../src/lib/seed-data');

after(() => {
  closeDb();
  temp.cleanup();
});

describe('password hashing', () => {
  it('stores a salted scrypt digest, never the plain password', () => {
    const digest = hashPassword('correct horse battery staple');
    assert.equal(digest.hash.includes('correct horse'), false);
    assert.equal(digest.hash.length, 128);
    assert.equal(digest.salt.length, 32);

    const second = hashPassword('correct horse battery staple');
    assert.notEqual(second.salt, digest.salt, 'each password gets a fresh salt');
    assert.notEqual(second.hash, digest.hash, 'identical passwords hash differently');
  });

  it('verifies the right password and rejects the wrong one', () => {
    const digest = hashPassword('quillpath-demo');
    assert.equal(verifyPassword('quillpath-demo', digest), true);
    assert.equal(verifyPassword('quillpath-demO', digest), false);
    assert.equal(verifyPassword('', digest), false);
  });
});

describe('demo account', () => {
  it('is seeded through the real hash path and accepts the documented password', () => {
    getDb();
    const user = findUserByLogin(DEMO_ACCOUNT.email);
    assert.ok(user, 'demo user exists after bootstrap');
    assert.equal(user.email, 'cenius@cenius.ai');
    assert.equal(
      verifyPassword('cenius', { hash: user.passwordHash, salt: user.passwordSalt }),
      true,
      'the seeded password verifies',
    );
    assert.notEqual(user.passwordHash, 'cenius', 'the password is not stored in plain text');
  });

  it('accepts the bare username as a sign-in identifier, case-insensitively', () => {
    assert.equal(findUserByLogin('cenius')?.email, 'cenius@cenius.ai');
    assert.equal(findUserByLogin('CENIUS@CENIUS.AI')?.email, 'cenius@cenius.ai');
    assert.equal(findUserByLogin('nobody@example.com'), null);
  });
});

describe('sessions', () => {
  it('resolves a live token to its user and revokes it on sign-out', () => {
    const user = findUserByLogin(DEMO_ACCOUNT.email);
    assert.ok(user);

    const token = createSessionToken();
    insertSession(user.id, token, new Date(Date.now() + 60_000));

    const resolved = resolveSessionUser(token);
    assert.equal(resolved?.id, user.id);

    deleteSession(token);
    assert.equal(resolveSessionUser(token), null, 'a revoked token resolves to nobody');
  });

  it('treats an expired session as signed out and deletes the row', () => {
    const user = findUserByLogin(DEMO_ACCOUNT.email);
    assert.ok(user);

    const token = createSessionToken();
    insertSession(user.id, token, new Date(Date.now() - 1_000));
    assert.equal(resolveSessionUser(token), null);

    const row = getDb().prepare('SELECT token FROM sessions WHERE token = ?').get(token);
    assert.equal(row, undefined, 'the expired row is cleaned up');
  });

  it('never resolves an empty or unknown token', () => {
    assert.equal(resolveSessionUser(''), null);
    assert.equal(resolveSessionUser('not-a-real-token'), null);
  });

  it('names the session cookie in one place', () => {
    assert.equal(SESSION_COOKIE, 'quillpath_session');
  });
});
