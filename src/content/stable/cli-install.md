---
title: "Install the CLI"
section: "Get started"
order: 3
description: "Install the quillpath command, check a content directory, and preview a build without the dev server."
---

The `quillpath` command is a thin wrapper around the same content pipeline the
portal uses. It is optional — the development server renders everything the CLI can
render — but it is useful in continuous integration and when you want to check
frontmatter without a browser.

## Install

Install the CLI globally if you want it on your `PATH`:

```bash
npm install --global @quillpath/cli
quillpath --version
```

Or use it once without installing anything:

```bash
npx @quillpath/cli check
```

The CLI has no configuration file of its own. It reads `src/content` relative to
the current directory, so run it from the repository root.

## Check a content directory

`quillpath check` validates every guide and prints one line per problem:

```bash
quillpath check --version stable
```

The checks are the ones that actually break a portal:

- The file lives inside a version directory.
- Frontmatter parses and carries `title`, `section`, `order` and `description`.
- `order` is a number, not a string.
- No two guides in the same version share a slug.
- No guide links to a slug that does not exist.

A clean run prints a summary and exits with status 0, which makes it safe to put in
a pre-commit hook or a CI step.

### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | No problems found |
| 1 | Content problems found |
| 2 | The content directory could not be read |

## Preview a production build

`quillpath build` compiles the content pipeline into a static bundle so you can
review exactly what a published portal would serve:

```bash
quillpath build --out .quillpath/preview
npx serve .quillpath/preview
```

The preview contains the rendered guides, the sidebar data and the outline for each
page. Personal features — bookmarks, reading progress and notes — are server
rendered by the portal, so they stay inert in a static preview.

## Use it in CI

A minimal workflow step that fails a pull request when a guide is malformed:

```yaml
- name: Check docs
  run: npx @quillpath/cli check --version stable
```

Pair it with a link checker if your guides cross-reference each other heavily. The
`check` command validates internal `/docs/...` links against the guide sets it finds
on disk.
