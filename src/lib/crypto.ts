import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'quillpath_session';

/** Seven days, matching the `sessions.expires_at` rows. */
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const SCRYPT_KEY_LENGTH = 64;

export interface PasswordDigest {
  hash: string;
  salt: string;
}

/**
 * scrypt with a per-user random salt. The salt and hash are stored in separate
 * columns, so a dump of one column alone is useless.
 */
export function hashPassword(password: string): PasswordDigest {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex');
  return { hash, salt };
}

/** Constant-time comparison of a candidate password against a stored digest. */
export function verifyPassword(password: string, digest: PasswordDigest): boolean {
  const expected = Buffer.from(digest.hash, 'hex');
  if (expected.length !== SCRYPT_KEY_LENGTH) return false;
  const candidate = scryptSync(password, digest.salt, SCRYPT_KEY_LENGTH);
  return timingSafeEqual(candidate, expected);
}

/** An opaque, unguessable session token. Stored server-side so it is revocable. */
export function createSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function createId(): string {
  return randomUUID();
}

/**
 * Cookie attributes for the session token.
 *
 * `secure` is deliberately false: the portal is verified over plain HTTP, and a
 * Secure cookie would be dropped by the browser, walling a freshly signed-in
 * reader out on the very next request. Set `QUILLPATH_COOKIE_SECURE=true` when
 * the portal is served over HTTPS.
 */
export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.QUILLPATH_COOKIE_SECURE === 'true',
    maxAge: maxAgeSeconds,
  };
}
