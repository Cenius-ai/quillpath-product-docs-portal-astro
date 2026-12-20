import type { APIRoute } from 'astro';
import { fieldErrors, docTargetSchema } from '../../../lib/validation';
import { json, problem, readBody, unauthorized } from '../../../lib/http';
import { getGuide } from '../../../lib/docs';
import { createBookmark, listBookmarks } from '../../../lib/queries';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return unauthorized();
  return json({ bookmarks: listBookmarks(locals.user.id) });
};

/**
 * Create a bookmark. The guide is looked up in the content collections, so the
 * stored title and section are trusted from the collection rather than the
 * client (D6), and a slug that does not exist is rejected with a 400.
 */
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return unauthorized();

  const body = await readBody(request);
  const parsed = docTargetSchema.safeParse(body);
  if (!parsed.success) {
    return problem('Check the guide reference.', 400, fieldErrors(parsed.error));
  }

  const guide = await getGuide(parsed.data.docVersion, parsed.data.docSlug);
  if (!guide) {
    return problem('That guide does not exist in this documentation set.', 400, {
      docSlug: 'Unknown guide.',
    });
  }

  const bookmark = createBookmark(locals.user.id, {
    version: guide.version,
    slug: guide.slug,
    title: guide.title,
    section: guide.section,
  });

  return json({ bookmark });
};
