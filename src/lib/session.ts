import type { AstroCookies } from 'astro';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  hashPassword,
  sessionCookieOptions,
  verifyPassword,
} from './crypto';
import {
  deleteSession,
  findUserByLogin,
  insertSession,
  resolveSessionUser,
  toSessionUser,
} from './queries';
import type { SessionUser } from './types';

/**
 * A throwaway digest used to burn the same scrypt work when the account does
 * not exist, so a wrong password and an unknown email take comparable time.
 */
let decoyDigest: { hash: string; salt: string } | null = null;

function getDecoyDigest(): { hash: string; salt: string } {
  if (!decoyDigest) decoyDigest = hashPassword('quillpath-decoy-password');
  return decoyDigest;
}

export function currentUser(cookies: AstroCookies): SessionUser | null {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return resolveSessionUser(token);
}

export interface SignInResult {
  user: SessionUser | null;
}

/** Verifies credentials and, on success, opens a server-side session. */
export function signIn(cookies: AstroCookies, identifier: string, password: string): SignInResult {
  const user = findUserByLogin(identifier);
  if (!user) {
    verifyPassword(password, getDecoyDigest());
    return { user: null };
  }

  const ok = verifyPassword(password, { hash: user.passwordHash, salt: user.passwordSalt });
  if (!ok) return { user: null };

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  insertSession(user.id, token, expiresAt);
  cookies.set(SESSION_COOKIE, token, sessionCookieOptions(Math.floor(SESSION_TTL_MS / 1000)));

  return { user: toSessionUser(user) };
}

/** Revokes the session row server-side, then clears the cookie. */
export function signOut(cookies: AstroCookies): void {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (token) deleteSession(token);
  cookies.delete(SESSION_COOKIE, { path: '/' });
}
