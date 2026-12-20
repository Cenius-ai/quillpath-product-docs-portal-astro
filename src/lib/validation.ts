import { z } from 'zod';

/**
 * Runtime validation at the request boundary. Every schema strips unknown keys
 * (zod's default for objects is to strip), so a request cannot smuggle extra
 * columns into a write.
 */

export const MAX_NOTE_LENGTH = 2000;

export const signinSchema = z.object({
  email: z
    .string({ error: 'Enter your email address.' })
    .trim()
    .min(1, 'Enter your email address.')
    .max(254, 'That email address is too long.'),
  password: z
    .string({ error: 'Enter your password.' })
    .min(1, 'Enter your password.')
    .max(200, 'That password is too long.'),
});

export const docTargetSchema = z.object({
  docVersion: z.enum(['stable', 'next'], { error: 'Unknown documentation set.' }),
  docSlug: z
    .string({ error: 'A guide slug is required.' })
    .trim()
    .min(1, 'A guide slug is required.')
    .max(200, 'That guide slug is too long.'),
});

export const noteCreateSchema = docTargetSchema.extend({
  body: z
    .string({ error: 'Write something first.' })
    .trim()
    .min(1, 'Write something before saving.')
    .max(MAX_NOTE_LENGTH, `Notes are limited to ${MAX_NOTE_LENGTH} characters.`),
});

export const noteUpdateSchema = z.object({
  body: z
    .string({ error: 'Write something first.' })
    .trim()
    .min(1, 'Write something before saving.')
    .max(MAX_NOTE_LENGTH, `Notes are limited to ${MAX_NOTE_LENGTH} characters.`),
});

export const progressSchema = docTargetSchema.extend({
  percent: z.coerce
    .number({ error: 'Progress must be a number.' })
    .refine((value) => Number.isFinite(value), 'Progress must be a number.'),
});

/** First message per field, shaped for inline display next to the input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || 'form';
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
