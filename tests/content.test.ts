import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { readFrontmatter } from './helpers';

/**
 * The documentation is the product, so it is tested like data: two complete
 * version sets, valid frontmatter, unique slugs, and an introduction in each set
 * (the version switcher falls back to it).
 */

const CONTENT_ROOT = join(import.meta.dirname, '..', 'src', 'content');

function listMarkdown(version: string): string[] {
  const walk = (directory: string): string[] => {
    const entries = readdirSync(directory, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) files.push(...walk(full));
      else if (entry.name.endsWith('.md')) files.push(full);
    }
    return files;
  };
  return walk(join(CONTENT_ROOT, version));
}

function toSlug(file: string, version: string): string {
  return file
    .slice(join(CONTENT_ROOT, version).length + 1)
    .replace(/\\/g, '/')
    .replace(/\.md$/, '');
}

describe('stable documentation set', () => {
  const files = listMarkdown('stable');
  const guides = files.map((file) => ({
    file,
    slug: toSlug(file, 'stable'),
    data: readFrontmatter(readFileSync(file, 'utf8')),
  }));

  it('ships at least eight guides', () => {
    assert.ok(guides.length >= 8, `expected >= 8 stable guides, found ${guides.length}`);
  });

  it('gives every guide a title, section, numeric order and description', () => {
    for (const guide of guides) {
      assert.ok(guide.data.title, `${guide.slug} is missing a title`);
      assert.ok(guide.data.section, `${guide.slug} is missing a section`);
      assert.ok(guide.data.description, `${guide.slug} is missing a description`);
      assert.ok(
        guide.data.order !== undefined && !Number.isNaN(Number(guide.data.order)),
        `${guide.slug} has a non-numeric order`,
      );
    }
  });

  it('has a unique slug per guide and an introduction', () => {
    const slugs = guides.map((guide) => guide.slug);
    assert.equal(new Set(slugs).size, slugs.length, 'slugs must be unique');
    assert.ok(slugs.includes('introduction'), 'the set needs an introduction');
  });

  it('spans three sections', () => {
    const sections = new Set(guides.map((guide) => guide.data.section));
    assert.equal(sections.size, 3);
    assert.ok(sections.has('Get started'));
    assert.ok(sections.has('Core concepts'));
    assert.ok(sections.has('Guides'));
  });
});

describe('next documentation set', () => {
  const files = listMarkdown('next');
  const guides = files.map((file) => ({
    slug: toSlug(file, 'next'),
    data: readFrontmatter(readFileSync(file, 'utf8')),
  }));

  it('ships at least eight guides with an introduction', () => {
    assert.ok(guides.length >= 8);
    assert.ok(guides.some((guide) => guide.slug === 'introduction'));
  });

  it('shares most guide paths with the stable set so the switcher keeps the reader in place', () => {
    const stableSlugs = new Set(listMarkdown('stable').map((file) => toSlug(file, 'stable')));
    const shared = guides.filter((guide) => stableSlugs.has(guide.slug));
    assert.ok(shared.length >= 5, 'the two sets should mostly overlap');
  });

  it('documents at least one guide the stable set does not have', () => {
    const stableSlugs = new Set(listMarkdown('stable').map((file) => toSlug(file, 'stable')));
    const unique = guides.filter((guide) => !stableSlugs.has(guide.slug));
    assert.ok(unique.length >= 1, 'the next set should introduce new guides');
  });
});

describe('markdown bodies', () => {
  it('give every guide at least two second-level headings for the on-this-page outline', () => {
    for (const version of ['stable', 'next']) {
      for (const file of listMarkdown(version)) {
        const body = readFileSync(file, 'utf8').split(/^---$/m).slice(2).join('---');
        const headings = body.match(/^## /gm) ?? [];
        assert.ok(
          headings.length >= 2,
          `${file} has ${headings.length} h2 headings; the outline needs at least two`,
        );
      }
    }
  });
});
