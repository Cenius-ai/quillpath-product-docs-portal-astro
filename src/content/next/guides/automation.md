---
title: "Automation"
section: "Guides"
order: 4
description: "Wire incremental publishes into CI: cache the content store, gate on checks, promote the reviewed artifact."
---

> **Preview** — the incremental cache described here is enabled on hosted workspaces
> and available locally behind `QUILLPATH_INCREMENTAL=1`.

A documentation pipeline should fail before a bad guide reaches a reader, and it
should take seconds when nothing changed. This guide wires the 2.5 CLI into a CI
provider without assuming which one you use.

## The four stages

```text
check  ->  publish  ->  review  ->  promote
```

Each stage is one command, each exits non-zero on failure, and only the last one
touches production.

### 1. Check

```bash
quillpath check --channel stable --full
```

`--full` revalidates every internal link rather than only changed guides. Run it on
pull requests; run the incremental version on branch pushes to keep them fast.

### 2. Publish

```bash
quillpath publish --channel stable --env preview --json > publish.json
```

`--json` prints machine-readable output:

```json
{ "artifact": "art_8b21", "channel": "stable", "guides": 10, "reused": 34 }
```

Cache the content store between runs to make the incremental path effective:

```yaml
- uses: actions/cache@v4
  with:
    path: .quillpath/cache
    key: quillpath-${{ hashFiles('src/content/**/*.md') }}
```

Without the cache every publish is a cold build. The cache is content-addressed, so a
stale key is safe — it costs a rebuild, never a wrong artifact.

### 3. Review

Preview URLs are immutable per artifact. Post the artifact id and URL on the pull
request; reviewers read the exact build that will ship.

For a release branch, require one approval on the environment rather than in the CI
provider. The approval is then recorded against the artifact, which is what an audit
needs to see.

### 4. Promote

```bash
quillpath promote "$ARTIFACT" --env production
```

Two rules make this safe in automation:

- Promote an artifact id, never `--latest`. `--latest` re-resolves at promotion time
  and can ship a build nobody reviewed.
- Promotion is idempotent. Retrying a timed-out job is safe and exits 0 when the
  artifact is already current.

## Fail loudly, retry narrowly

| Exit code | Retry? | Meaning |
| --- | --- | --- |
| 1 | No | Content problem; a retry changes nothing |
| 2 | No | Configuration missing |
| 3 | Yes, with backoff | Server rejected the request |

Retrying a content failure wastes time and hides the actual error in a wall of job
logs. Retrying a rejected publish is worth it: it is usually a token or a transient
rejection.

## A complete job

```yaml
jobs:
  docs:
    steps:
      - run: npm install --no-audit --no-fund
      - run: npx @quillpath/cli@next check --full
      - uses: actions/cache@v4
        with:
          path: .quillpath/cache
          key: quillpath-${{ hashFiles('src/content/**/*.md') }}
      - run: npx @quillpath/cli@next publish --channel stable --env preview --json
      - run: npx @quillpath/cli@next promote "$ARTIFACT" --env production
        if: github.ref == 'refs/heads/release'
```

Keep the promote step behind a branch condition. A pipeline that promotes from every
branch is a pipeline that publishes a feature branch to customers.

## Scheduled work

Two jobs belong on a schedule rather than on push:

- **Link checking against production** catches links broken by external sites.
  Weekly is enough.
- **Stale-guide reports** list guides whose `updated` date is older than a threshold
  and whose section has changed recently. Monthly, delivered to the docs owner.
