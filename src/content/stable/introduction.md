---
title: "Introduction"
section: "Get started"
order: 1
description: "What Quillpath is, the mental model behind a portal, and who each part of the product is for."
---

Quillpath turns a folder of Markdown files into a versioned product documentation
portal. The files stay in your repository, reviewable in the same pull requests as
the code they describe; Quillpath assembles them into a sidebar, a version switcher,
an on-this-page outline and a reading experience that works on a phone.

This guide is the map. It explains the concepts the rest of the documentation
assumes, and points at the shortest path to a running portal.

## Who a portal is for

A documentation portal serves three audiences at once, and they want different
things from the same page.

- **Evaluators** arrive from a landing page with one question: "will this solve my
  problem?" They read the introduction and the quickstart, and they leave if the
  first screen is a PDF.
- **Practitioners** come back every day. They need the sidebar to be stable, the
  outline to be accurate and the previous/next links to follow the order they are
  reading in.
- **Contributors** edit the source. They need the writing loop to be a text editor
  and a `git diff`, not a browser-based content manager.

Quillpath keeps all three on the same artifact: Markdown in the repository.

## The mental model

Four nouns cover the whole product.

| Noun | What it is | Where it comes from |
| --- | --- | --- |
| Guide | One Markdown file, one page | A `.md` file in a version directory |
| Section | A sidebar group of guides | The `section` frontmatter field |
| Version set | A complete set of guides | A directory: `stable` or `next` |
| Workspace | The published portal | Your repository plus a Quillpath project |

A guide's position in the sidebar comes from its `section` and `order` frontmatter.
Nothing is configured in a database, and there is no drag-and-drop editor to fall
out of sync with the files.

### Why the version sets are directories

If a directory holds a complete set of guides, switching versions is a directory
switch. There is no partial merge to reason about, and a pre-release set can
diverge as far as it needs to before it is promoted.

## What ships with this portal

This portal is the reference implementation of the reading experience:

- A sectioned sidebar generated from the guides of the version you are reading.
- A Stable/Next dropdown that keeps you on the same guide when that guide exists
  in the other set.
- An on-this-page outline built from the article's second- and third-level
  headings, with the active section highlighted as you scroll.
- Previous and next cards at the foot of each guide, following sidebar order.
- A personal layer — bookmarks, reading position and private notes — available
  once you sign in.

## Next step

Read [Quickstart](/docs/stable/quickstart) to bring a portal up locally, or jump to
[Workspaces](/docs/stable/workspaces) if you are already running one.
