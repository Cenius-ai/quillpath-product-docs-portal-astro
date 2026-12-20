import type { APIRoute } from 'astro';
import { json } from '../../../lib/http';

export const prerender = false;

/** The signed-in reader, or null. Used by the islands and by the demo tour. */
export const GET: APIRoute = async ({ locals }) => {
  return json({ user: locals.user ?? null });
};
