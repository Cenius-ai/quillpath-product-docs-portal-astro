import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const { fieldErrors, noteCreateSchema, progressSchema, signinSchema } = await import(
  '../src/lib/validation'
);
const { safeNextPath, readBody } = await import('../src/lib/http');
const { humanizeTimestamp, percentLabel, readingMinutes } = await import('../src/lib/format');

describe('sign-in validation', () => {
  it('requires an email and a password', () => {
    const result = signinSchema.safeParse({ email: '', password: '' });
    assert.equal(result.success, false);
    if (!result.success) {
      const errors = fieldErrors(result.error);
      assert.equal(errors.email, 'Enter your email address.');
      assert.equal(errors.password, 'Enter your password.');
    }
  });

  it('trims the email but keeps the password exactly as typed', () => {
    const parsed = signinSchema.parse({ email: '  cenius@cenius.ai ', password: ' cenius ' });
    assert.equal(parsed.email, 'cenius@cenius.ai');
    assert.equal(parsed.password, ' cenius ');
  });
});

describe('note validation', () => {
  it('rejects an empty body and a body over 2000 characters', () => {
    assert.equal(
      noteCreateSchema.safeParse({ docVersion: 'stable', docSlug: 'quickstart', body: '  ' }).success,
      false,
    );
    assert.equal(
      noteCreateSchema.safeParse({
        docVersion: 'stable',
        docSlug: 'quickstart',
        body: 'x'.repeat(2001),
      }).success,
      false,
    );
    assert.equal(
      noteCreateSchema.safeParse({
        docVersion: 'stable',
        docSlug: 'quickstart',
        body: 'x'.repeat(2000),
      }).success,
      true,
    );
  });

  it('only accepts the two documentation sets', () => {
    assert.equal(
      noteCreateSchema.safeParse({ docVersion: 'latest', docSlug: 'quickstart', body: 'hi' }).success,
      false,
    );
  });

  it('strips unknown fields instead of passing them through', () => {
    const parsed = noteCreateSchema.parse({
      docVersion: 'stable',
      docSlug: 'quickstart',
      body: 'hello',
      userId: 'attacker',
      id: 'forged',
    });
    assert.deepEqual(Object.keys(parsed).sort(), ['body', 'docSlug', 'docVersion']);
  });
});

describe('progress validation', () => {
  it('coerces numeric strings and rejects non-numbers', () => {
    assert.equal(
      progressSchema.parse({ docVersion: 'next', docSlug: 'quickstart', percent: '42' }).percent,
      42,
    );
    assert.equal(
      progressSchema.safeParse({ docVersion: 'next', docSlug: 'quickstart', percent: 'high' }).success,
      false,
    );
  });
});

describe('next-path safety', () => {
  it('allows same-origin paths and rejects open redirects', () => {
    assert.equal(safeNextPath('/dashboard'), '/dashboard');
    assert.equal(safeNextPath('/docs/stable/quickstart?x=1'), '/docs/stable/quickstart?x=1');
    assert.equal(safeNextPath('//evil.example/steal'), '/dashboard');
    assert.equal(safeNextPath('https://evil.example'), '/dashboard');
    assert.equal(safeNextPath('javascript:alert(1)'), '/dashboard');
    assert.equal(safeNextPath(null), '/dashboard');
    assert.equal(safeNextPath('/dashboard', '/fallback'), '/dashboard');
  });
});

describe('request bodies', () => {
  it('reads JSON and form-encoded bodies, and survives malformed JSON', async () => {
    const jsonBody = await readBody(
      new Request('http://localhost/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.c', password: 'x' }),
      }),
    );
    assert.equal(jsonBody.email, 'a@b.c');

    const formBody = await readBody(
      new Request('http://localhost/api', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: 'email=a%40b.c&password=x',
      }),
    );
    assert.equal(formBody.email, 'a@b.c');

    const broken = await readBody(
      new Request('http://localhost/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not json',
      }),
    );
    assert.deepEqual(broken, {});
  });
});

describe('formatting', () => {
  it('humanises timestamps and never renders a negative age', () => {
    const now = Date.parse('2025-07-15T12:00:00Z');
    assert.equal(humanizeTimestamp(new Date(now - 30_000).toISOString(), now), 'Just now');
    assert.equal(humanizeTimestamp(new Date(now - 5 * 60_000).toISOString(), now), '5 min ago');
    assert.equal(humanizeTimestamp(new Date(now - 3 * 3_600_000).toISOString(), now), '3 hours ago');
    assert.equal(humanizeTimestamp(new Date(now - 26 * 3_600_000).toISOString(), now), 'Yesterday');
    assert.equal(humanizeTimestamp(new Date(now - 5 * 86_400_000).toISOString(), now), '5 days ago');
    assert.equal(humanizeTimestamp(new Date(now + 86_400_000).toISOString(), now), 'Just now');
    assert.equal(humanizeTimestamp('not-a-date', now), 'Unknown date');
  });

  it('derives a reading time with a one-minute floor', () => {
    assert.equal(readingMinutes(''), 1);
    assert.equal(readingMinutes('word '.repeat(220)), 1);
    assert.equal(readingMinutes('word '.repeat(660)), 3);
  });

  it('formats percentages as whole numbers inside 0–100', () => {
    assert.equal(percentLabel(0), '0%');
    assert.equal(percentLabel(46.4), '46%');
    assert.equal(percentLabel(140), '100%');
    assert.equal(percentLabel(-3), '0%');
  });
});
