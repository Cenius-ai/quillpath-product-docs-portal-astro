---
title: "Version sets"
section: "Core concepts"
order: 3
description: "How the stable and next documentation sets stay separate, and how switching between them behaves."
---

Quillpath ships a documentation portal with two version sets. **Stable** documents
what customers are running today. **Next** documents what the next release will
change. Both are complete directories of Markdown, and the reader chooses between
them with one dropdown.

## Two sets, one directory each

```text
src/content/
├── stable/     the published set, tied to the current release
└── next/       the pre-release set, tied to the upcoming release
```

A set is complete on its own. It does not inherit from the other set and it does
not need to: duplicating a guide between sets is intentional, because the next set
exists to describe *different behaviour* of the same page.

### What belongs in next

Put a guide in `next` when its content is wrong for the released product:

- A command that gained a flag.
- An API response that changed shape.
- A concept the next release renames.

Do not put marketing copy for unreleased features in `next`. A version set is a
claims surface; unreleased claims belong in a blog post.

## Switching versions

The dropdown in the reading header offers the sets that exist, labelling the current
one. Switching behaves in three defined ways:

1. **The same slug exists in the other set.** The reader stays on the same guide:
   `/docs/stable/quickstart` becomes `/docs/next/quickstart`.
2. **The slug does not exist there.** The reader lands on that set's introduction.
   A guide that was removed in the next release therefore cannot produce a 404 from
   the switcher.
3. **The target set does not exist.** The switcher omits it entirely rather than
   offering a link that cannot resolve.

The version is part of the URL at all times, so a link a reader shares always
carries the set it was read in. Nothing is stored in a cookie.

### Reading position when switching

Reading progress is tracked per guide *per version*. Reading half of
`/docs/stable/publishing` does not mark `/docs/next/publishing` as half read, since
the two pages make different claims. Bookmarks behave the same way.

## Keeping the sets in sync

Sets drift. That is expected, and the goal is to make drift visible rather than to
eliminate it. Two habits keep it manageable:

- **Promote by directory, not by file.** When a release ships, copy `next` over
  `stable` in one commit, then diff. The diff is the list of documentation changes
  that shipped.
- **Review the diff of the pair.** Any pull request that touches a guide in one set
  should say whether the other set needs the same change.

### A promotion in practice

```bash
rm -rf src/content/stable
cp -R src/content/next src/content/stable
git diff --stat src/content/stable
```

Then write the release notes from the diff and delete the parts of `next` that
describe deprecated behaviour.

## When to add a third set

Do not. Two sets cover "what customers run" and "what is coming". A third set means
you are documenting two historical releases at once, and readers stop trusting the
dropdown. Keep the previous release available as a tagged archive on a static host
instead.
