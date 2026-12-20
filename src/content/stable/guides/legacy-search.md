---
title: "Search index"
section: "Guides"
order: 4
description: "How the stable search index is built, tuned and queried, and where its limits are."
---

> This page describes the index used by the stable documentation set. The next
> release replaces it; see the next set's guides if you are evaluating the upcoming
> behaviour.

Search in the stable portal is a prebuilt inverted index, generated during publish
and shipped with the artifact. There is no search server and no query-time network
call.

## What gets indexed

Each guide contributes three fields:

| Field | Source | Weight |
| --- | --- | --- |
| `title` | frontmatter `title` | 4 |
| `headings` | every `##` and `###` heading | 2 |
| `body` | the rendered text, tags stripped | 1 |

Weights are summed, so a query that matches a title outranks the same word buried in
a paragraph. Frontmatter `description` is indexed with the body, not separately.

### What is not indexed

- Code fences are indexed verbatim, including identifiers.
- Images and alt text are not indexed.
- Text inside HTML blocks is stripped.

If a term is only visible in a screenshot, search will not find it. Write it in the
prose.

## Build the index

The index is built automatically on publish. To build it without uploading:

```bash
quillpath search build --version stable --out .quillpath/index
```

The output is a single compressed file with a manifest:

```text
.quillpath/index/
├── manifest.json      guide count, build time, checksum
└── index.bin          term -> guide and heading postings
```

Sizes stay small: a 200-guide set is usually under 400KB, which is why the file ships
inside the artifact and loads from the same origin as the pages.

## Querying

The browser and the API use the same query engine, with these rules:

- Queries are lowercased and tokenised on whitespace and punctuation.
- Every token must match (AND), in any field.
- A trailing `*` enables prefix matching: `webhook*` matches `webhooks`.
- Quoted phrases must appear contiguously in one field.

Ranking is by summed field weight, then by guide order inside its section, so equally
relevant results appear in reading order rather than arbitrarily.

### Tuning results

Three settings are exposed per workspace:

```json
{
  "search": {
    "minTermLength": 2,
    "boostHeadings": 2,
    "stopwords": ["the", "and", "for"]
  }
}
```

`minTermLength` guards against one-character queries that match everything.
`boostHeadings` raises the weight of heading matches; lower it if heading-matched
results feel too dominant.

## Limits of the stable index

The stable index has three limits worth knowing before you design around it:

1. **No stemming.** `publish` and `publishing` are different terms; prefix matching
   covers some of the gap.
2. **No typo tolerance.** `webhoks` returns nothing.
3. **Rebuild on every publish.** Large sets re-index fully rather than incrementally,
   which adds a few seconds to a publish.

Each of these is addressed in the next release's index, which is why this page does
not exist in the next documentation set.
