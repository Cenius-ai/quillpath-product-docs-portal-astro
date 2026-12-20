---
title: "Content model"
section: "Core concepts"
order: 2
description: "The 2.5 content model: the new updated field, callout semantics, and stricter frontmatter validation."
---

> **Changed in 2.5** — an optional `updated` field joins the frontmatter, and
> frontmatter validation rejects unknown keys instead of ignoring them.

The content model is still five required fields plus Markdown. 2.5 adds one optional
field and tightens validation, both in service of the same goal: a guide that loads
is a guide the sidebar, outline and pager can trust.

## Frontmatter in 2.5

```yaml
---
title: "Content model"
section: "Core concepts"
order: 2
description: "The 2.5 content model: the new updated field and stricter validation."
updated: 2025-07-14
---
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | string | yes | 2–40 characters, no trailing period |
| `section` | string | yes | Groups the guide in the sidebar |
| `order` | number | yes | Integer; ties break by slug |
| `description` | string | yes | 20–160 characters, sentence case |
| `updated` | date | no | ISO `YYYY-MM-DD`; defaults to the last commit date |

### Unknown keys are rejected

In 2.4 a typo such as `secton:` was ignored, the guide fell into an empty section and
nobody noticed for a week. In 2.5 an unknown key fails the content check:

```text
guides/publishing.md: unknown frontmatter key "secton"
```

That is a breaking change for repositories that carry extra keys for their own
tooling. Move tooling metadata into a `meta` block, which is passed through
untouched:

```yaml
meta:
  owner: docs-team
  review-by: 2025-09-01
```

## Callout semantics

New in 2.5, callouts are part of the content model rather than a Markdown
convention, and each one has a defined meaning:

| Callout | Meaning | Shown to readers |
| --- | --- | --- |
| **Changed in 2.5** | Behaviour differs from the stable set | Yes |
| **Preview** | Available behind a flag today | Yes |
| **Preview only** | Implemented, not flag-enabled | Yes |
| **Deprecated** | Will be removed in the following release | Yes |

A *Deprecated* callout must name the replacement in the same paragraph. The content
check fails a deprecation notice that does not, because "this is going away" without
a next step is how readers end up on stale pages.

## Headings and the outline

The outline still comes from `##` and `###`. 2.5 adds an anchor slug column to the
build manifest so external links can target a heading without guessing the id:

```json
{ "publishing": { "anchors": ["what-a-build-contains", "cache-invalidation"] } }
```

Those anchors are stable across builds as long as the heading text does not change.
Renaming a heading is a URL change for anything that deep-links to it.

## Slugs

Slugs are unchanged: the file path relative to the version directory, minus the
extension. The rules are worth repeating because they are enforced:

- Lowercase letters, digits and hyphens per segment.
- Unique within a version set.
- Treat as public API — a rename needs a redirect.

## Reading order

Sidebar order and pager order are the same computation: sections in first-seen order,
guides by `order`, ties alphabetically. 2.5 exposes the computed order at
`/_quillpath/order.json` in preview builds so tests can assert it directly instead of
scraping the sidebar.
