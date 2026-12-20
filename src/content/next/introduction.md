---
title: "Introduction"
section: "Get started"
order: 1
description: "The 2.5 documentation set: what changed in the portal, and how to read guides that describe unreleased behaviour."
---

This is the **next** documentation set. It describes Quillpath 2.5, which is in
pre-release. Anything here may change before it ships, and some of it is already
available behind a feature flag on hosted workspaces.

If you are running Quillpath 2.4, read the stable set instead — the two sets disagree
on purpose wherever behaviour changed.

## What 2.5 changes

Four changes affect how guides are written and read:

- **Search is served at query time.** The prebuilt index is gone, and search now
  matches stemmed terms and tolerates a single typo. The stable set's search guide
  describes the index this replaces.
- **Version sets carry a channel.** `stable` and `next` become labels over channels,
  so a workspace can publish one set under two names during a migration.
- **Guides gain an `updated` date.** The portal shows "updated N days ago" on the
  article header and on listings.
- **Publishing is incremental.** A publish that touches three guides re-renders
  three pages instead of the whole set.

## The mental model, restated

The four nouns are unchanged: a **guide** is a Markdown file, a **section** groups
guides in the sidebar, a **version set** is a directory of guides, and a
**workspace** owns domains and environments.

What changed is that a version set is no longer a directory name the portal assumes.
It is a label declared in the workspace, mapped onto a directory. That is what makes
channels possible without renaming directories.

### What this means for contributors

Nothing, if you are happy with `stable` and `next`. The directory layout stays
`src/content/stable` and `src/content/next`. The mapping is written for you when a
workspace is created.

## Reading these guides

Guides in this set use three callouts:

> **Changed in 2.5** — behaviour that differs from the stable set.

> **Preview** — available on hosted workspaces today, flag-gated.

> **Preview only** — implemented but not flagged on; expect rough edges.

If a guide has no callout, treat it as documenting behaviour that already exists in
2.4 and is unchanged.

## Where to go next

- [Quickstart](/docs/next/quickstart) to run 2.5 locally with the same command as
  the stable set.
- [Version sets](/docs/next/versions) to understand channels before you plan a
  release migration.
- [Automation](/docs/next/guides/automation) for the incremental publish pipeline in
  CI.
