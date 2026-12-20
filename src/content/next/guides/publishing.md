---
title: "Publishing"
section: "Guides"
order: 1
description: "Incremental publishes in 2.5: separate publish and promote steps, content hashes and what a partial rebuild skips."
---

> **Changed in 2.5** — publish and promote are separate commands, and a publish that
> touches three guides renders three pages instead of the whole set.

Publishing renders a channel's guides and produces an immutable artifact. Promotion
moves an artifact to an environment. The split is the headline change: you can review
an artifact, then promote exactly that artifact without rebuilding it.

## Publish

```bash
quillpath publish --channel stable --env preview
```

```text
collected  10 guides (stable)
hashed     3 changed, 7 unchanged
validated  10 guides, 0 problems
rendered   3 pages in 380ms
uploaded   artifact art_8b21 (reusing 34 unchanged pages)
preview    https://preview-quillpath.quillpath.dev/?artifact=art_8b21
```

A publish reuses rendered pages whose content hash and frontmatter are unchanged.
The sidebar and outline data are always regenerated, because they depend on the whole
set — reordering one guide changes the pager for its neighbours.

### What a partial rebuild skips

| Work | Skipped when |
| --- | --- |
| Markdown compile | File content hash unchanged |
| Outline extraction | Compile skipped |
| Sidebar and pager | Never skipped |
| Link validation | Skipped for unchanged guides on incremental publishes |

Link validation is the one place where incremental publishing is weaker than a full
build: if guide A links to guide B and only B changes, A is not revalidated. Run
`quillpath check --full` in CI to close that gap.

## Promote

```bash
quillpath promote art_8b21 --env production
```

Promotion verifies the artifact exists, was built from the channel it claims, and
passed validation. Then it moves the environment's pointer in one step.

Promotion is idempotent: promoting the same artifact twice is a no-op that exits 0.
That makes it safe to retry from CI without special-casing "already promoted".

## Content hashes

2.5 hashes content at two levels:

- **Guide hash** — the file's Markdown plus its frontmatter. Used for incremental
  rendering.
- **Artifact hash** — every guide hash plus the channel config. Used to decide
  whether a promotion is a no-op.

Two consequences worth knowing:

1. Reformatting a code fence changes the guide hash and triggers a render, even if
   the rendered HTML is identical.
2. Changing only the channel `label` changes the artifact hash and triggers a full
   publish, because every page header renders the label.

## Environments and promotion rules

An environment can require approvals:

```bash
quillpath envs rules production --require-approval 1
```

With one approval required, a promotion from a token without `release:approve`
creates a pending request instead of promoting. Approvers see the artifact diff —
which guides changed, and by how much — rather than a bare artifact id.

## Rolling back

```bash
quillpath rollback --env production
```

Rollback promotes the previous artifact. Because artifacts are immutable, this is a
pointer move: no rebuild, no re-validation, and the rollback lands in under a second.

Keep the last five artifacts browserable. Quillpath retains them for 30 days by
default; pinned artifacts are kept until unpinned.

## Troubleshooting

- **`hash mismatch on promote`** — the artifact was rebuilt between review and
  promotion. Promote the artifact id you reviewed.
- **`channel has no introduction`** — add one; the version switcher falls back to it.
- **`approval required`** — the environment has approval rules; ask an approver or
  use a token with `release:approve`.
