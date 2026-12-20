---
title: "Quickstart"
section: "Get started"
order: 2
description: "Bring a Quillpath portal up on your machine in about ten minutes, from clone to first published guide."
---

This quickstart produces a working portal on your machine: guides rendering with a
sidebar, a version switcher and an outline. It takes about ten minutes and needs
only Node.js and a terminal.

## Before you start

You need two things installed:

1. **Node.js 22 or newer.** Check with `node --version`.
2. **npm 10 or newer**, which ships with Node.

You do not need a database server, an account, or a network connection after the
dependencies are installed. Everything a portal needs is in the repository.

## Install and run

Clone the portal and install its dependencies:

```bash
git clone https://github.com/quillpath/quillpath-docs.git
cd quillpath-docs
npm install
```

Start the development server:

```bash
npm run dev
```

The server prints the address it bound to. Open `http://localhost:4321` and you
should see the portal home page with the stable and next guide sets listed.

### Reading your first guide

Open any guide from the home page. The layout has three columns on a wide screen:

- The sectioned sidebar on the left, showing every guide in the version you are
  reading.
- The article in the middle, rendered from Markdown.
- The on-this-page outline on the right.

The outline only appears when the article has at least two headings — a short
guide does not need one.

## Write a guide

Every guide is one Markdown file inside a version directory. To add a guide to the
stable set, create `src/content/stable/guides/my-first-guide.md`:

```markdown
---
title: "My first guide"
section: "Guides"
order: 5
description: "One sentence that appears in listings and search results."
---

Start with a paragraph that tells the reader what this page is for.

## The first section

Sections become entries in the on-this-page outline.
```

Save the file. The page is available at `/docs/stable/guides/my-first-guide` and
appears in the sidebar under **Guides** in the same moment — the dev server picks
up new content files without a restart.

## Check the version switch

Open `/docs/stable/quickstart`, then use the version dropdown in the reading header
to pick **Next**. If `quickstart` exists in the next set you stay on it; if it does
not, you land on the next set's introduction instead of a broken link.

## Common first-run problems

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Error: Cannot find module` | Dependencies were not installed | Run `npm install` |
| Sidebar shows a guide twice | Two files share a slug | Rename one file |
| Guide missing from the sidebar | File is outside a version directory | Move it into `src/content/stable` or `src/content/next` |

## Next step

Read [Install the CLI](/docs/stable/cli-install) to script the same loop, or
[Content model](/docs/stable/content-model) to understand how frontmatter drives the
sidebar.
