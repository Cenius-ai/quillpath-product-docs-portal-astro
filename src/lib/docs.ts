import { getCollection, render } from 'astro:content';
import type { MarkdownHeading } from 'astro';
import type { DocVersion, Guide, GuideSection, TocEntry } from './types';
import { DOC_VERSIONS } from './types';

/**
 * Guides come from two Astro content collections — `stable` and `next` — so the
 * version switcher is a first-class concept rather than a filename trick.
 *
 * Sidebar order: sections in the order below (falling back to first appearance
 * for a section nobody registered), guides by `order`, ties broken by slug so
 * two contributors adding a guide on the same day cannot shuffle the sidebar
 * differently on different machines.
 */

const SECTION_ORDER = ['Get started', 'Core concepts', 'Guides'];

export const VERSION_META: Record<
  DocVersion,
  { label: string; release: string; summary: string }
> = {
  stable: {
    label: 'Stable',
    release: '2.4',
    summary: 'The published documentation set your customers are running today.',
  },
  next: {
    label: 'Next',
    release: '2.5',
    summary: 'Pre-release guides for the upcoming release. Behaviour may change.',
  },
};

export function guideUrl(version: DocVersion, slug: string): string {
  return `/docs/${version}/${slug}`;
}

function compareGuides(a: Guide, b: Guide): number {
  if (a.order !== b.order) return a.order - b.order;
  return a.slug.localeCompare(b.slug);
}

export async function listGuides(version: DocVersion): Promise<Guide[]> {
  const entries = await getCollection(version);
  return entries
    .map((entry) => ({
      version,
      slug: entry.id,
      title: entry.data.title,
      section: entry.data.section,
      order: entry.data.order,
      description: entry.data.description,
    }))
    .sort(compareGuides);
}

export function groupGuides(guides: Guide[]): GuideSection[] {
  const bySection = new Map<string, Guide[]>();
  for (const guide of guides) {
    const bucket = bySection.get(guide.section);
    if (bucket) {
      bucket.push(guide);
    } else {
      bySection.set(guide.section, [guide]);
    }
  }

  const rank = (title: string): number => {
    const index = SECTION_ORDER.indexOf(title);
    return index === -1 ? SECTION_ORDER.length : index;
  };

  return [...bySection.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([title, sectionGuides]) => ({
      title,
      guides: [...sectionGuides].sort(compareGuides),
    }));
}

export async function getGuideSections(version: DocVersion): Promise<GuideSection[]> {
  return groupGuides(await listGuides(version));
}

export function flattenGuides(sections: GuideSection[]): Guide[] {
  return sections.flatMap((section) => section.guides);
}

export async function getGuide(version: DocVersion, slug: string): Promise<Guide | null> {
  const guides = await listGuides(version);
  return guides.find((guide) => guide.slug === slug) ?? null;
}

export function findNeighbours(
  guides: Guide[],
  slug: string,
): { previous: Guide | null; next: Guide | null } {
  const index = guides.findIndex((guide) => guide.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? guides[index - 1] ?? null : null,
    next: index < guides.length - 1 ? guides[index + 1] ?? null : null,
  };
}

/**
 * Where the version switcher should send a reader: the same guide when it
 * exists in the target set, otherwise that set's introduction.
 */
export function resolveSwitchSlug(
  targetGuides: Guide[],
  currentSlug: string,
): { slug: string; sameGuide: boolean } {
  const match = targetGuides.find((guide) => guide.slug === currentSlug);
  if (match) return { slug: match.slug, sameGuide: true };
  const introduction = targetGuides.find((guide) => guide.slug === 'introduction');
  return { slug: introduction?.slug ?? targetGuides[0]?.slug ?? 'introduction', sameGuide: false };
}

export function toTocEntries(headings: MarkdownHeading[]): TocEntry[] {
  return headings
    .filter((heading) => heading.depth === 2 || heading.depth === 3)
    .map((heading) => ({ depth: heading.depth, text: heading.text, slug: heading.slug }));
}

export interface RenderedGuide {
  guide: Guide;
  Content: Awaited<ReturnType<typeof render>>['Content'];
  toc: TocEntry[];
  body: string;
}

export async function renderGuide(version: DocVersion, slug: string): Promise<RenderedGuide | null> {
  const entry = (await getCollection(version)).find((candidate) => candidate.id === slug);
  if (!entry) return null;

  const rendered = await render(entry);
  const body = typeof (entry as { body?: unknown }).body === 'string' ? String((entry as { body?: string }).body) : '';

  return {
    guide: {
      version,
      slug: entry.id,
      title: entry.data.title,
      section: entry.data.section,
      order: entry.data.order,
      description: entry.data.description,
    },
    Content: rendered.Content,
    toc: toTocEntries(rendered.headings),
    body,
  };
}

/** Every guide in both sets, used by the command palette. */
export async function getAllGuides(): Promise<Guide[]> {
  const perVersion = await Promise.all(DOC_VERSIONS.map((version) => listGuides(version)));
  return perVersion.flat();
}
