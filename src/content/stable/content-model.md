---
title: "Content model"
section: "Core concepts"
order: 2
description: "Frontmatter fields, slugs, section grouping and the rules the sidebar, outline and pager follow."
---

Every guide is a Markdown file with a small frontmatter block. Those five fields are
the entire content model, and they decide how the sidebar, the outline and the
previous/next pager behave.

## Frontmatter

A guide begins with a YAML block:

```yaml
---
title: "Publishing"
section: "Guides"
order: 1
description: "Push a build to an environment and promote it to production."
---
```

Unvalidated frontmatter is the most common cause of a broken sidebar, so the fields
are validated when content is loaded and a bad file fails loudly instead of
rendering an empty page.

| Field | Type | Required | Used for |
| --- | --- | --- | --- |
| `title` | string | yes | The `h1`, the sidebar label, the pager cards |
| `section` | string | yes | The sidebar group heading |
| `order` | number | yes | Position inside the section, and reading order |
| `description` | string | yes | Listings, the guide header and metadata |

### Titles are labels, not sentences

Keep titles short enough to fit a 240px sidebar without wrapping to three lines:
two to four words. Put the longer explanation in `description`.

## Slugs and URLs

A slug is the file path relative to the version directory, without the extension.

```
src/content/stable/guides/publishing.md  ->  /docs/stable/guides/publishing
src/content/stable/quickstart.md         ->  /docs/stable/quickstart
```

Renaming a file changes its URL, so treat slugs as public API. If a URL moves, add a
redirect in the workspace so existing links and search results keep working.

### Slug rules

- Lowercase letters, digits and hyphens in each segment.
- No two guides in the same version share a slug.
- A slug may contain slashes to nest it under a directory, and the nesting is only
  cosmetic — the sidebar grouping comes from `section`, not from the directory.

## Sections and ordering

Guides are grouped by `section` and sorted by `order` inside each group. The first
appearance of a section fixes its position in the sidebar; subsequent sections are
appended in the order they are first encountered while sorting by `order`.

```text
stable
├── Get started      introduction, quickstart, cli-install
├── Core concepts    workspaces, content-model, versions
└── Guides           publishing, custom-domains, webhooks, legacy-search
```

Ordering is deterministic: ties on `order` break alphabetically by slug so two
contributors adding a guide at the same time cannot shuffle the sidebar differently
on different machines.

## Headings and the outline

The on-this-page outline is built from the second- and third-level headings of the
rendered article.

- `##` headings become the outline entries.
- `###` headings are nested beneath the preceding `##`.
- `####` and deeper are intentionally ignored — a four-level outline is a sign the
  article should be split.

Give headings unique text within a page. Two headings with the same text get
distinct anchor ids by suffixing a counter, which is correct but makes links
fragile.

## Reading order and the pager

Previous and next links follow the same order as the sidebar: sections in order,
guides in `order` inside each section. They never cross version sets, so a reader
staying inside `next` cannot be thrown into a stable guide without noticing.
