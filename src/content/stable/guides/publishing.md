---
title: "Publishing"
section: "Guides"
order: 1
description: "Build a version set, push it to an environment and promote it to production without breaking live URLs."
---

Publishing takes the guides in a version set, renders them and copies the result to
an environment. This guide covers the commands, what a build contains, and how to
promote a build without breaking the URLs readers already have.

## The publish pipeline

A publish runs four steps in order, and stops at the first failure:

1. **Collect** — read every Markdown file in the version set.
2. **Validate** — frontmatter, slug uniqueness and internal links.
3. **Render** — compile Markdown to HTML and build the outline data.
4. **Upload** — send the artifact to the target environment.

Because validation runs before rendering, a single malformed guide fails the publish
rather than shipping a page with an empty sidebar.

## Publish to preview

Preview is where authors look at their work:

```bash
quillpath publish --env preview
```

Every publish prints the artifact id and a URL:

```text
collected  10 guides (stable)
validated  10 guides, 0 problems
rendered   37 pages in 2.1s
uploaded   artifact art_71c4
preview    https://preview-quillpath.quillpath.dev
```

Preview URLs are immutable per artifact. Sharing `?artifact=art_71c4` pins the build
so a reviewer sees exactly what was published, even after ten newer builds.

## Promote to production

Production publishes are the same command with a different target:

```bash
quillpath publish --env production --artifact art_71c4
```

Pinning the artifact id means what you reviewed is what ships. Publishing without
`--artifact` builds fresh, which is fine on a release branch but wrong when a
reviewer has just signed off on a preview.

### Atomic promotion

Promotion swaps a pointer, not files. Old pages stay addressable until the new build
is durable, so a reader mid-article during a promotion sees a complete page, not a
half-copied one. If the new build fails validation, the pointer never moves.

## What a build contains

| Part | Contents |
| --- | --- |
| HTML | One page per guide, rendered at its slug |
| Outline | Heading tree for each page |
| Sidebar | Section and guide metadata for both sets |
| Assets | Locally referenced images and fonts |
| Manifest | Artifact id, version set, guide count, build time |

A build does **not** contain bookmarks, reading progress or notes. Those are
per-reader records served by the portal at request time.

## Cache invalidation

Published pages are cached aggressively at the edge. A promotion invalidates by
artifact rather than by URL, so every page from the previous build is retired in one
step.

If you publish under a custom domain with its own CDN in front, purge that CDN after
promotion. Quillpath cannot invalidate a cache it does not own, and a stale page on
your CDN outranks a fresh one from ours.

## Rolling back

Rollback republishes the previous artifact:

```bash
quillpath rollback --env production
```

The command lists recent artifacts and republishes the one before the current
pointer. Because artifacts are immutable, a rollback is a pointer move with the same
atomicity as a promotion — and it is fast, since nothing is re-rendered.

## Troubleshooting failed publishes

- **`validation failed: duplicate slug`** — two files in the same set resolve to one
  slug, usually a leftover copy from a branch merge.
- **`validation failed: missing frontmatter`** — usually a guide saved with an empty
  YAML block.
- **`rendered 0 pages`** — the version directory is empty or the path is wrong; check
  that `src/content/<version>` exists.
- **`upload rejected: 413`** — the build exceeded the artifact size limit, almost
  always from committed images. Move screenshots to a static host.
