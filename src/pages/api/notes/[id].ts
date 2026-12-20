import type { APIRoute } from 'astro';
import { fieldErrors, noteUpdateSchema } from '../../../lib/validation';
import { json, notFound, problem, readBody, unauthorized } from '../../../lib/http';
import { deleteNote, updateNote } from '../../../lib/queries';

export const prerender = false;

/**
 * Both handlers are scoped to the signed-in reader in the WHERE clause, so a
 * note id belonging to somebody else behaves exactly like a missing id: 404.
 */
export const PATCH: APIRoute = async ({ params, request, locals }) => {
  if (!locals.user) return unauthorized();

  const id = params.id ?? '';
  const body = await readBody(request);
  const parsed = noteUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return problem('Check your note.', 400, fieldErrors(parsed.error));
  }

  const note = updateNote(locals.user.id, id, parsed.data.body);
  if (!note) return notFound();

  return json({ note });
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  if (!locals.user) return unauthorized();

  const id = params.id ?? '';
  if (id === '' || !deleteNote(locals.user.id, id)) {
    return notFound();
  }
  return json({ ok: true });
};
