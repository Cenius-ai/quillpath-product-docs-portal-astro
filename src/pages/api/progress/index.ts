import type { APIRoute } from 'astro';
import { fieldErrors, progressSchema } from '../../../lib/validation';
import { json, problem, readBody, unauthorized } from '../../../lib/http';
import { getGuide } from '../../../lib/docs';
import { listProgress, upsertProgress } from '../../../lib/queries';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return unauthorized();
  return json({ progress: listProgress(locals.user.id) });
};

/**
 * Upsert the reading percentage for one guide. The percentage is clamped to
 * 0–100 server-side before it reaches the CHECK constraint, and one row per
 * user+guide+version is updated in place.
 */
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return unauthorized();

  const body = await readBody(request);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return problem('Check the reading position.', 400, fieldErrors(parsed.error));
  }

  const guide = await getGuide(parsed.data.docVersion, parsed.data.docSlug);
  if (!guide) {
    return problem('That guide does not exist in this documentation set.', 400, {
      docSlug: 'Unknown guide.',
    });
  }

  const record = upsertProgress(locals.user.id, {
    version: guide.version,
    slug: guide.slug,
    title: guide.title,
    percent: parsed.data.percent,
  });

  return json({ progress: record });
};
