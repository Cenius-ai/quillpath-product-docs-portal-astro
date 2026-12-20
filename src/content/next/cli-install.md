---
title: "Install the CLI"
section: "Get started"
order: 3
description: "The 2.5 CLI: incremental dev server, content checks and the new promote command."
---

> **Changed in 2.5** — `quillpath dev` replaces `quillpath build --watch`, and
> `quillpath promote` replaces `publish --env production`.

The CLI in 2.5 is organised around the four things you actually do: check content,
run a dev server, publish an artifact, promote an artifact.

## Install

```bash
npm install --global @quillpath/cli@next
quillpath --version
```

The `@next` tag installs the pre-release line. Use `@latest` on machines that publish
stable content; the two CLI versions are wire-compatible but the pre-release one
sends `channel` in publish payloads.

## Commands in 2.5

| Command | Replaces | What it does |
| --- | --- | --- |
| `check` | `check` | Validate frontmatter, slugs and internal links |
| `dev` | `build --watch` | Serve and rebuild incrementally |
| `publish` | `publish` | Render a set into an immutable artifact |
| `promote` | `publish --env production` | Move an artifact to an environment |

### check

```bash
quillpath check --version next --strict-updated
```

`--strict-updated` fails a guide whose `updated` date is in the future, which catches
a mis-set build clock in CI.

### dev

```bash
quillpath dev --port 4321
```

`dev` watches the content directories, rebuilds only what changed and serves the
portal without a build step. It prints per-file rebuild timings so a slow guide is
visible immediately.

### publish and promote

```bash
quillpath publish --version next --env preview
quillpath promote art_71c4 --env production
```

Note the split: `publish` produces an artifact, `promote` moves one. Previously a
single command did both, which made it impossible to promote a reviewed artifact
without rebuilding it. Artifact ids are the unit of review.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success |
| 1 | Content problems |
| 2 | Configuration missing or unreadable |
| 3 | Publish rejected by the server |

Exit code 3 is new in 2.5 and distinguishes a rejected publish from a local content
problem, which matters for CI retry logic: retry 3, do not retry 1.

## Migrating from the 2.4 CLI

The two commands that do not exist in 2.5 are `build --watch` and
`publish --env production`. Replace them as follows:

```bash
# 2.4
quillpath build --watch
quillpath publish --env production

# 2.5
quillpath dev
quillpath promote art_71c4 --env production
```

Everything else keeps its name and flags. Scripts that parse stdout should be
checked: the 2.5 publish summary is a table rather than key/value lines.
