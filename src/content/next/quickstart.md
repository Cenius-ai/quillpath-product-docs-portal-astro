---
title: "Quickstart"
section: "Get started"
order: 2
description: "Run the 2.5 portal locally, including incremental publishing and the new reading header."
---

> **Changed in 2.5** — the development server publishes incrementally, so the first
> request after a content change is slower and later requests are faster. This guide
> notes where that is visible.

The 2.5 quickstart is the same three commands as the stable set: install, run, open.
This page covers what is new around them.

## Run it

```bash
git clone https://github.com/quillpath/quillpath-docs.git
cd quillpath-docs
npm install
npm run dev
```

Open `http://localhost:4321`. On a first run the server builds a content cache in
`.quillpath/cache`; the log line looks like this:

```text
[content] built 20 guides in 1.4s (cold cache)
[content] watching src/content
```

Subsequent changes touch the cache instead of rebuilding it:

```text
[content] rebuilt 1 guide (guides/publishing) in 42ms
```

If you see a full rebuild on every change, the cache directory is not writable.
That is slow but not broken.

## What changed on a guide page

The reading header now carries the guide's `updated` date and a reading-time
estimate, both computed at render time:

```text
Quillpath docs / Stable / Guides / Publishing
Updated 3 days ago · 6 min read
```

Nothing extra is authored: `updated` comes from the file's last commit when the
portal runs inside a repository, and reading time is derived from word count at 220
words per minute.

### The updated date in CI

When the portal builds outside a git checkout — a tarball, a container with a shallow
clone — there is no commit to read. Set `QUILLPATH_BUILD_DATE` in that environment
and every guide without history uses it:

```bash
QUILLPATH_BUILD_DATE=2025-07-01T00:00:00Z npm run build
```

## Write your first guide for 2.5

Create `src/content/next/guides/example.md`:

```markdown
---
title: "Example"
section: "Guides"
order: 6
description: "A guide added while reading the next documentation set."
---

Prose first, then sections.

## A section

Two or three paragraphs are enough to check the outline.
```

The sidebar updates in place, the incremental rebuild log line names the file, and
the previous/next cards around the new guide re-link without a restart.

## Problems specific to 2.5

| Symptom | Cause | Fix |
| --- | --- | --- |
| Every change is a full rebuild | Cache directory not writable | Ensure `.quillpath/cache` is writable |
| `updated` shows a build date for every guide | Not running inside a git checkout | Expected; set `QUILLPATH_BUILD_DATE` |
| Version dropdown offers one set | Only one directory exists | Author both sets, or hide the switcher |
| Reading time looks wrong | Very short guide | Correct behaviour: minimum is 1 min |

## Next

[Install the CLI](/docs/next/cli-install) covers the `check` and `dev` commands,
including the new `--incremental` flag.
