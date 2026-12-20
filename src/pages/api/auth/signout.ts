import type { APIRoute } from 'astro';
import { json, wantsHtml } from '../../../lib/http';
import { signOut } from '../../../lib/session';

export const prerender = false;

/** Revokes the session row server-side, clears the cookie, then redirects. */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  signOut(cookies);

  if (wantsHtml(request)) {
    return redirect('/', 303);
  }
  return json({ ok: true });
};
