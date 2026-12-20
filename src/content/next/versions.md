---
title: "Version sets"
section: "Core concepts"
order: 3
description: "How channels replace hard-coded version sets in 2.5, and a migration plan that keeps URLs alive."
---

> **Changed in 2.5** — version sets are declared as channels in the workspace
> config. The reader-facing behaviour is unchanged: two dropdown entries, one URL
> segment.

The word "set" still means a complete directory of guides. What changes is where the
portal learns the set's name: from the directory in 2.4, from the workspace config in
2.5.

## Declaring a channel

```json
{
  "channels": {
    "stable": { "path": "src/content/stable", "label": "Stable (2.5)" },
    "next": { "path": "src/content/next", "label": "Next (2.6)" }
  }
}
```

The `label` is what the reader sees in the version dropdown. Keeping the label
separate from the key is what lets a portal say "Stable (2.5)" while the URL stays
`/docs/stable/...`.

## Switching behaviour

The three rules from 2.4 carry over exactly, because readers depend on them:

1. Same slug exists in the target channel → stay on the same guide.
2. Slug missing → land on the target channel's introduction.
3. Target channel not configured → omit it from the dropdown.

Rule 2 is the one people ask about. Falling back to the introduction is deliberate:
a reader who switches versions should never see a 404 from a control that the portal
itself rendered.

### What if the introduction is missing

A channel with no `introduction` guide is a configuration error. The content check
fails the build with:

```text
channel "next" has no introduction guide (expected src/content/next/introduction.md)
```

That single rule removes the most confusing failure mode of a version switcher.

## Per-channel reading state

Bookmarks and reading progress are keyed by `(user, channel, slug)`. A guide that
exists in both channels therefore holds two independent records. That is intentional:
the two pages make different claims, and "half read" means half of *that* page.

Notes follow the same rule. A note written on the stable publishing guide does not
appear on the next one, so a note about current behaviour cannot be mistaken for a
note about unreleased behaviour.

## Migrating from directory-named sets

A migration that keeps every URL alive, in four steps:

1. **Add the channel config.** Declare `stable` and `next` pointing at the existing
   directories. Nothing changes for readers.
2. **Publish and verify.** All URLs, both dropdown entries, and the switcher
   fallback should behave exactly as before.
3. **Rename one channel at a time.** Add a redirect from the old name to the new one
   in the same publish, so `/docs/stable/quickstart` continues to resolve.
4. **Remove the redirect** after a release cycle. Links in the wild have moved on by
   then, or they were never used.

> **Preview** — step 3 can be automated with `quillpath channels rename`, which
> writes the redirect entries for every guide in the channel.

## When not to use channels

If your channel config would contain exactly `stable` and `next` forever, the config
buys you nothing and the 2.4 directory convention is simpler. Add channels when you
actually need to rename one, alias one, or pin a third to a release candidate.
