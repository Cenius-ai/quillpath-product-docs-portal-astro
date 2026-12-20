/**
 * Shared types for the portal's data layer. These mirror the SQLite schema in
 * `schema.ts` one-to-one, with camelCase names for the application side.
 */

export const DOC_VERSIONS = ['stable', 'next'] as const;
export type DocVersion = (typeof DOC_VERSIONS)[number];

export function isDocVersion(value: unknown): value is DocVersion {
  return value === 'stable' || value === 'next';
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
}

export interface StoredUser extends SessionUser {
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  docVersion: DocVersion;
  docSlug: string;
  docTitle: string;
  sectionTitle: string;
  createdAt: string;
}

export interface ProgressRecord {
  id: string;
  userId: string;
  docVersion: DocVersion;
  docSlug: string;
  docTitle: string;
  percent: number;
  lastReadAt: string;
}

export interface Note {
  id: string;
  userId: string;
  docVersion: DocVersion;
  docSlug: string;
  docTitle: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

/** A guide as read from the `stable` or `next` content collection. */
export interface Guide {
  version: DocVersion;
  slug: string;
  title: string;
  section: string;
  order: number;
  description: string;
}

export interface GuideSection {
  title: string;
  guides: Guide[];
}

export interface TocEntry {
  depth: number;
  text: string;
  slug: string;
}
