import type { APIRoute } from 'astro';
import { fieldErrors, noteCreateSchema } from '../../../lib/validation';
import { json, problem, readBody, unauthorized } from '../../../lib/http';
import { getGuide } from '../../../lib/docs';
import { createNote, listNotes } from '../../../lib/queries';
import { isDocVersion } from '../../../lib/types';

export const prerender = false;

/**
 * List the reader's notes. With `?docVersion=…&docSlug=…` the list is scoped to
 * one guide; without it, the whole account's notes are returned (dashboard).
 */
export const GET: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return unauthorized();

  const url = new URL(request.url);
  const docVersion = url.searchParams.get('docVersion');
  const docSlug = url.searchParams.get('docSlug');

  if (docVersion !== null && docSlug !== null) {
    if (!isDocVersion(docVersion) || docSlug.length === 0) {
      return problem('Check the guide reference.', 400);
    }
    return json({
      notes: listNotes(locals.user.id, { version: docVersion, slug: docSlug }),
    });
  }

  return json({ notes: listNotes(locals.user.id) });
};

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return unauthorized();

  const body = await readBody(request);
  const parsed = noteCreateSchema.safeParse(body);
  if (!parsed.success) {
    return problem('Check your note.', 400, fieldErrors(parsed.error));
  }

  const guide = await getGuide(parsed.data.docVersion, parsed.data.docSlug);
  if (!guide) {
    return problem('That guide does not exist in this documentation set.', 400, {
      docSlug: 'Unknown guide.',
    });
  }

  const note = createNote(locals.user.id, {
    version: guide.version,
    slug: guide.slug,
    title: guide.title,
    body: parsed.data.body,
  });

  return json({ note }, 201);
};
