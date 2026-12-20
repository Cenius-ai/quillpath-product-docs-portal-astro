import type { APIRoute } from 'astro';
import { fieldErrors, signinSchema } from '../../../lib/validation';
import { json, problem, readBody, safeNextPath, wantsHtml } from '../../../lib/http';
import { signIn } from '../../../lib/session';

export const prerender = false;

/**
 * Sign in. Accepts JSON from the island and a form-encoded POST from the plain
 * <form> fallback, so the login works even if the bundle never loads.
 *
 * One non-enumerating message covers "unknown email" and "wrong password"; the
 * email the reader typed is preserved by the client.
 */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const body = await readBody(request);
  const parsed = signinSchema.safeParse(body);

  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    if (wantsHtml(request)) {
      return redirect('/signin?error=invalid', 303);
    }
    return problem('Check the highlighted fields.', 400, fields);
  }

  const { user } = signIn(cookies, parsed.data.email, parsed.data.password);

  if (!user) {
    if (wantsHtml(request)) {
      const target = safeNextPath(body.next, '/dashboard');
      return redirect(`/signin?error=invalid&next=${encodeURIComponent(target)}`, 303);
    }
    return problem('Email or password is incorrect.', 401);
  }

  const destination = safeNextPath(body.next, '/dashboard');
  if (wantsHtml(request)) {
    return redirect(destination, 303);
  }
  return json({ user, next: destination });
};
