/**
 * The demo account and the sample records the dashboard needs on a first run.
 *
 * Everything here is deterministic so a fresh clone demonstrates the product
 * immediately and re-seeding is a no-op.
 */

export const DEMO_ACCOUNT = {
  email: 'cenius@cenius.ai',
  username: 'cenius',
  password: 'cenius',
  displayName: 'Cenius Demo',
} as const;

export const SAMPLE_BOOKMARKS = [
  {
    version: 'stable',
    slug: 'guides/publishing',
    title: 'Publishing',
    section: 'Guides',
  },
  {
    version: 'next',
    slug: 'quickstart',
    title: 'Quickstart',
    section: 'Get started',
  },
  {
    version: 'stable',
    slug: 'guides/webhooks',
    title: 'Webhooks',
    section: 'Guides',
  },
] as const;

export const SAMPLE_PROGRESS = [
  { version: 'stable', slug: 'introduction', title: 'Introduction', percent: 100 },
  { version: 'stable', slug: 'content-model', title: 'Content model', percent: 46 },
  { version: 'next', slug: 'versions', title: 'Version sets', percent: 18 },
] as const;

export const SAMPLE_NOTES = [
  {
    version: 'stable',
    slug: 'guides/webhooks',
    title: 'Webhooks',
    body:
      'Verify the signature against the raw body before parsing it. Our gateway ' +
      're-serialises JSON, so the HMAC silently fails unless we keep the bytes.',
  },
  {
    version: 'stable',
    slug: 'guides/publishing',
    title: 'Publishing',
    body:
      'Ask the release manager which artifact id was approved before promoting. ' +
      'The preview URL pins the artifact, so verify it matches.',
  },
  {
    version: 'next',
    slug: 'versions',
    title: 'Version sets',
    body:
      'Migration plan: declare channels first, then rename one at a time with a ' +
      'redirect in the same publish. Do not rename both in one release.',
  },
] as const;
