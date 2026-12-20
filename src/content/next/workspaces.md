---
title: "Workspaces"
section: "Core concepts"
order: 1
description: "Workspaces in 2.5: channels, per-environment pinning and the permission model that replaces roles."
---

> **Changed in 2.5** — roles become a set of scopes. `editor` and `viewer` still work
> as presets, but a workspace can define its own.

A workspace owns everything about a portal that is not content: channels, domains,
environments and access. It is the unit you switch between when one team maintains
more than one documentation site.

## Channels

A channel is a named label over a version directory. The two defaults map straight
onto the directories:

```json
{
  "channels": {
    "stable": { "path": "src/content/stable", "promoteTo": "production" },
    "next": { "path": "src/content/next", "promoteTo": "preview" }
  }
}
```

What channels buy you, over hard-coded directory names:

- **A migration path.** Rename `stable` to `v2` in the config, move the directory, and
  every URL keeps working because the channel name — not the directory — appears in
  the sidebar label and the reader's version dropdown.
- **Two names for one set.** During a release window, publish one directory under
  `stable` and `v2.5` so both dropdown entries point at identical content while
  readers migrate.

### Channels and URLs

The URL still carries the channel: `/docs/stable/publishing`. Changing a channel's
name therefore changes URLs, which is why a rename is a two-step operation with a
redirect in between.

## Environments

An environment receives artifacts. 2.5 makes the mapping explicit instead of
implicit:

| Environment | Fed by | Hostname |
| --- | --- | --- |
| `preview` | every successful publish | `preview-<workspace>.quillpath.dev` |
| `production` | promotions only | your custom domain |

`preview` is disposable. `production` is what search engines see, so it only ever
changes through a promotion of a reviewed artifact.

## Access

Access in 2.5 is a set of scopes rather than a single role:

| Scope | Grants |
| --- | --- |
| `content:read` | Read unpublished preview builds |
| `content:write` | Publish artifacts |
| `release:promote` | Promote artifacts to an environment |
| `workspace:admin` | Domains, members, deletion |

The presets map onto scopes:

```text
viewer  -> content:read
editor  -> content:read, content:write, release:promote
owner   -> all four
```

Mint a custom set when a teammate needs to promote without being able to touch
domains:

```bash
quillpath members add sam@acme.dev --scopes content:read,release:promote
```

Scopes are checked on the server for every request. A token with `content:read` that
requests a promotion gets a 403 with `code: insufficient_scope`, and the attempt is
logged against the token id — not the user — so a leaked token is traceable.

## Common configurations

**One product, one channel.** Most small teams never touch channels: `stable` points
at one directory, `next` at another, and releases are a directory swap.

**Two products, two workspaces.** Separate workspaces keep domains and members
separate. Sharing one workspace across products is the single most common source of
accidental cross-publishing.

**A long-lived preview channel.** Teams that ship weekly often add a `preview`
channel pinned to a release candidate branch. It behaves like `next` but is promoted
directly, which keeps `next` free for exploratory docs.
