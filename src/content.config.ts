import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

/**
 * A guide is one authored Markdown file. `section` groups guides in the sidebar
 * and `order` fixes their reading order inside that section.
 */
const guideSchema = z.object({
  title: z.string(),
  section: z.string(),
  order: z.number(),
  description: z.string(),
});

const stable = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/stable' }),
  schema: guideSchema,
});

const next = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/next' }),
  schema: guideSchema,
});

export const collections = { stable, next };
