/**
 * Small HTTP helpers shared by the API routes. Handlers accept JSON (the
 * islands) and form-encoded bodies (a no-JS submit), so the sign-in form still
 * works if the bundle fails to load.
 */

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export interface FieldErrorBody {
  error: string;
  fields?: Record<string, string>;
}

export function problem(
  message: string,
  status: number,
  fields?: Record<string, string>,
): Response {
  const body: FieldErrorBody = { error: message };
  if (fields && Object.keys(fields).length > 0) body.fields = fields;
  return json(body, status);
}

export function unauthorized(): Response {
  return problem('Sign in to use this feature.', 401);
}

export function notFound(): Response {
  return problem('Not found.', 404);
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    try {
      const parsed: unknown = await request.json();
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return {};
    } catch {
      return {};
    }
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    try {
      const form = await request.formData();
      const body: Record<string, unknown> = {};
      form.forEach((value, key) => {
        if (typeof value === 'string') body[key] = value;
      });
      return body;
    } catch {
      return {};
    }
  }

  return {};
}

export function wantsHtml(request: Request): boolean {
  const contentType = request.headers.get('content-type') ?? '';
  return contentType.includes('application/x-www-form-urlencoded');
}

/**
 * Only same-origin, path-absolute destinations are allowed, which rules out an
 * open redirect through `?next=` (protocol-relative `//evil.example` included).
 */
export function safeNextPath(raw: unknown, fallback = '/dashboard'): string {
  if (typeof raw !== 'string' || raw.length === 0) return fallback;
  if (!raw.startsWith('/')) return fallback;
  if (raw.startsWith('//')) return fallback;
  if (raw.includes('\\')) return fallback;
  return raw;
}
