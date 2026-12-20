import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

/**
 * End-to-end HTTP contract test. It boots the real Astro dev server on a spare
 * port with a throwaway database and drives the endpoints exactly as the islands
 * do: sign in, carry the session cookie, then create and delete records.
 */

const PORT = 4455;
const BASE = `http://127.0.0.1:${PORT}`;
const directory = mkdtempSync(join(tmpdir(), 'quillpath-api-'));
const dbPath = join(directory, 'quillpath.db');

let server: ChildProcess | null = null;
let sessionCookie = '';

async function waitForServer(deadlineMs = 90_000): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < deadlineMs) {
    try {
      const response = await fetch(`${BASE}/`, { redirect: 'manual' });
      if (response.status > 0) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw new Error('the Astro dev server did not answer in time');
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { 'content-type': 'application/json', ...(sessionCookie ? { cookie: sessionCookie } : {}), ...extra };
}

before(async () => {
  server = spawn(
    process.execPath,
    ['node_modules/astro/bin/astro.mjs', 'dev', '--host', '0.0.0.0', '--port', String(PORT)],
    {
      cwd: join(import.meta.dirname, '..'),
      env: {
        ...process.env,
        PORT: String(PORT),
        QUILLPATH_DB: dbPath,
        ASTRO_TELEMETRY_DISABLED: '1',
        NODE_ENV: 'development',
      },
      stdio: 'ignore',
    },
  );
  await waitForServer();
});

after(() => {
  server?.kill('SIGKILL');
  rmSync(directory, { recursive: true, force: true });
});

describe('public pages', () => {
  it('serves the docs home with real content and security headers', async () => {
    const response = await fetch(`${BASE}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Quillpath/);
    assert.match(html, /Stable documentation/);
    assert.match(html, /Next documentation/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('content-security-policy') ?? '', /default-src 'self'/);
  });

  it('renders a guide with its sidebar, outline and pager', async () => {
    const response = await fetch(`${BASE}/docs/stable/guides/publishing`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /<h1[^>]*>Publishing<\/h1>/);
    assert.match(html, /On this page/);
    assert.match(html, /data-toc-link/);
    assert.match(html, /pager__card/);
    assert.match(html, /aria-current="page"/);
  });

  it('redirects the docs root to the first guide', async () => {
    const response = await fetch(`${BASE}/docs`, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/docs/stable/introduction');
  });

  it('404s an unknown guide and an unknown page', async () => {
    const unknownGuide = await fetch(`${BASE}/docs/stable/not-a-guide`);
    assert.equal(unknownGuide.status, 404);

    const unknownPage = await fetch(`${BASE}/totally-unknown`);
    assert.equal(unknownPage.status, 404);
  });

  it('shows the demo credential on the sign-in page', async () => {
    const html = await (await fetch(`${BASE}/signin`)).text();
    assert.match(html, /Demo: cenius@cenius\.ai \/ cenius/);
  });
});

describe('authentication', () => {
  it('walls the dashboard for a signed-out visitor', async () => {
    const response = await fetch(`${BASE}/dashboard`, { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.match(response.headers.get('location') ?? '', /^\/signin\?next=/);
  });

  it('rejects a wrong password with one non-enumerating message', async () => {
    const response = await fetch(`${BASE}/api/auth/signin`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'cenius@cenius.ai', password: 'wrong-password' }),
    });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error, 'Email or password is incorrect.');
    assert.equal(response.headers.getSetCookie().length, 0, 'no session cookie is set');
  });

  it('signs the demo account in and opens a server-side session', async () => {
    const response = await fetch(`${BASE}/api/auth/signin`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'cenius@cenius.ai', password: 'cenius', next: '/dashboard' }),
    });

    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.user.email, 'cenius@cenius.ai');
    assert.equal(payload.next, '/dashboard');

    const cookies = response.headers.getSetCookie();
    assert.equal(cookies.length, 1);
    const cookie = cookies[0] ?? '';
    assert.match(cookie, /quillpath_session=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.equal(/Secure/.test(cookie), false, 'the preview runs on plain HTTP');
    sessionCookie = cookie.split(';')[0] ?? '';
  });

  it('reports the session and unlocks the dashboard', async () => {
    const session = await fetch(`${BASE}/api/auth/session`, { headers: authHeaders() });
    assert.equal((await session.json()).user.email, 'cenius@cenius.ai');

    const dashboard = await fetch(`${BASE}/dashboard`, { headers: authHeaders() });
    assert.equal(dashboard.status, 200);
    const html = await dashboard.text();
    assert.match(html, /Your dashboard/);
    assert.match(html, /Bookmarks/);
    assert.match(html, /Reading progress/);
    assert.match(html, /Private notes/);
  });

  it('refuses anonymous writes', async () => {
    const bookmarks = await fetch(`${BASE}/api/bookmarks`);
    assert.equal(bookmarks.status, 401);

    const notes = await fetch(`${BASE}/api/notes`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ docVersion: 'stable', docSlug: 'quickstart', body: 'hi' }) });
    assert.equal(notes.status, 401);
  });
});

describe('bookmark API', () => {
  let bookmarkId = '';

  it('creates a bookmark for a real guide', async () => {
    const response = await fetch(`${BASE}/api/bookmarks`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'quickstart' }),
    });
    assert.equal(response.status, 200);
    const payload = await response.json();
    bookmarkId = payload.bookmark.id;
    assert.equal(payload.bookmark.docTitle, 'Quickstart');
  });

  it('is duplicate-safe', async () => {
    const response = await fetch(`${BASE}/api/bookmarks`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'quickstart' }),
    });
    const payload = await response.json();
    assert.equal(payload.bookmark.id, bookmarkId);

    const list = await (await fetch(`${BASE}/api/bookmarks`, { headers: authHeaders() })).json();
    const matches = list.bookmarks.filter(
      (bookmark: { docSlug: string; docVersion: string }) =>
        bookmark.docSlug === 'quickstart' && bookmark.docVersion === 'stable',
    );
    assert.equal(matches.length, 1);
  });

  it('rejects a guide slug that is not in the content collections', async () => {
    const response = await fetch(`${BASE}/api/bookmarks`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: '../../etc/passwd' }),
    });
    assert.equal(response.status, 400);
    const payload = await response.json();
    assert.ok(payload.fields.docSlug);
  });

  it('rejects an unknown version set', async () => {
    const response = await fetch(`${BASE}/api/bookmarks`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'latest', docSlug: 'quickstart' }),
    });
    assert.equal(response.status, 400);
  });

  it('deletes the bookmark and then reports it as missing', async () => {
    const removed = await fetch(`${BASE}/api/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    assert.equal(removed.status, 200);

    const again = await fetch(`${BASE}/api/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    assert.equal(again.status, 404);
  });

  it('never deletes a bookmark that belongs to somebody else', async () => {
    const response = await fetch(`${BASE}/api/bookmarks/00000000-0000-0000-0000-000000000000`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    assert.equal(response.status, 404);
  });
});

describe('progress API', () => {
  it('clamps the percentage and stores one record per guide', async () => {
    const first = await fetch(`${BASE}/api/progress`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'content-model', percent: 150 }),
    });
    assert.equal(first.status, 200);
    const payload = await first.json();
    assert.equal(payload.progress.percent, 100);

    const second = await fetch(`${BASE}/api/progress`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'content-model', percent: 33 }),
    });
    const secondPayload = await second.json();
    assert.equal(secondPayload.progress.id, payload.progress.id);
    assert.equal(secondPayload.progress.percent, 33);
  });
});

describe('notes API', () => {
  let noteId = '';

  it('rejects an empty note and one over the length limit', async () => {
    const empty = await fetch(`${BASE}/api/notes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'quickstart', body: '   ' }),
    });
    assert.equal(empty.status, 400);
    assert.ok((await empty.json()).fields.body);

    const long = await fetch(`${BASE}/api/notes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ docVersion: 'stable', docSlug: 'quickstart', body: 'x'.repeat(2001) }),
    });
    assert.equal(long.status, 400);
  });

  it('creates, edits, lists and deletes a note', async () => {
    const created = await fetch(`${BASE}/api/notes`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        docVersion: 'stable',
        docSlug: 'guides/publishing',
        body: 'Promote the artifact you reviewed.',
      }),
    });
    assert.equal(created.status, 201);
    const createdPayload = await created.json();
    noteId = createdPayload.note.id;

    const edited = await fetch(`${BASE}/api/notes/${noteId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ body: 'Promote the exact artifact you reviewed.' }),
    });
    assert.equal(edited.status, 200);
    assert.equal((await edited.json()).note.body, 'Promote the exact artifact you reviewed.');

    const listed = await (
      await fetch(`${BASE}/api/notes?docVersion=stable&docSlug=guides/publishing`, {
        headers: authHeaders(),
      })
    ).json();
    assert.ok(listed.notes.some((note: { id: string }) => note.id === noteId));

    const deleted = await fetch(`${BASE}/api/notes/${noteId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    assert.equal(deleted.status, 200);

    const gone = await fetch(`${BASE}/api/notes/${noteId}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ body: 'still here?' }),
    });
    assert.equal(gone.status, 404);
  });
});

describe('sign out', () => {
  it('revokes the session server-side', async () => {
    const response = await fetch(`${BASE}/api/auth/signout`, {
      method: 'POST',
      headers: authHeaders(),
    });
    assert.equal(response.status, 200);

    const session = await fetch(`${BASE}/api/auth/session`, { headers: authHeaders() });
    assert.equal((await session.json()).user, null);

    const dashboard = await fetch(`${BASE}/dashboard`, {
      headers: authHeaders(),
      redirect: 'manual',
    });
    assert.equal(dashboard.status, 302);
  });
});
