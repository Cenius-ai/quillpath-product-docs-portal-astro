import { defineMiddleware } from 'astro:middleware';
import { currentUser } from './lib/session';
import { safeNextPath } from './lib/http';
import { getDb } from './lib/db';

/**
 * Two jobs, both required on every response:
 *
 * 1. Resolve the session once per request and publish it on `Astro.locals.user`.
 * 2. Send a signed-out visitor away from the private dashboard, preserving the
 *    page they asked for so sign-in returns them there.
 *
 * Security headers are set here because the Node adapter adds none.
 * `script-src` allows inline only because Astro's dev client injects a small
 * bootstrap script; every application script is bundled and same-origin.
 *
 * Headers are set on the live response rather than on a copy: Astro attaches the
 * `Set-Cookie` values for `cookies.set()` to the exact Response object that comes
 * back through the middleware, so returning a new object would drop the session
 * cookie.
 */
const isProduction = process.env.NODE_ENV === 'production';

/**
 * `connect-src` gains `ws:` outside production because Astro's dev client opens
 * a same-origin hot-reload socket; the built server needs no websocket.
 */
const CONNECT_SRC = isProduction ? "connect-src 'self'" : "connect-src 'self' ws: wss:";

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    CONNECT_SRC,
    "form-action 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};

function harden(response: Response): Response {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

/**
 * The schema and the demo seed live on the boot path, not only in `install.sh`:
 * the first request on a fresh clone creates `data/quillpath.db` and seeds it, so
 * a container that was reused without running the installer still boots into a
 * working, populated app.
 */
let databaseReady = false;
function ensureDatabase(): void {
  if (databaseReady) return;
  getDb();
  databaseReady = true;
}

export const onRequest = defineMiddleware(async (context, next) => {
  ensureDatabase();

  const user = currentUser(context.cookies);
  context.locals.user = user;

  const path = context.url.pathname;
  const isPrivate = path === '/dashboard' || path.startsWith('/dashboard/');

  if (!user && isPrivate) {
    const target = safeNextPath(`${path}${context.url.search}`, '/dashboard');
    return harden(context.redirect(`/signin?next=${encodeURIComponent(target)}`, 302));
  }

  return harden(await next());
});
