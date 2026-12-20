import type { APIRoute } from 'astro';
import { json, notFound, unauthorized } from '../../../lib/http';
import { deleteBookmark } from '../../../lib/queries';

export const prerender = false;

/**
 * Remove one of the reader's own bookmarks. The DELETE is scoped by `user_id`,
 * so an id belonging to another account matches nothing and returns 404 —
 * identical to an id that does not exist.
 */
export const DELETE: APIRoute = async ({ params, locals }) => {
  if (!locals.user) return unauthorized();

  const id = params.id ?? '';
  if (id === '' || !deleteBookmark(locals.user.id, id)) {
    return notFound();
  }
  return json({ ok: true });
};
