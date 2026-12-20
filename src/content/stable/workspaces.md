---
title: "Workspaces"
section: "Core concepts"
order: 1
description: "How a workspace groups repositories, environments and publishing targets for one product."
---

A **workspace** is the top-level container in Quillpath. It owns the domains,
environments and collaborators for one product, and it is what you switch between
when your team maintains more than one documentation site.

## What a workspace holds

A workspace is a namespace with four things inside it:

- **Projects** — one per documentation portal. Most teams have a single project and
  a staging twin.
- **Domains** — the hostnames that serve published content.
- **Environments** — named publishing targets, typically `preview` and `production`.
- **Members** — people with access, and the role each one holds.

A workspace does not hold content. Content lives in your repository; the workspace
holds everything that is not content.

## Create a workspace

Creating a workspace is the first step in every Quillpath project:

```bash
quillpath workspaces create acme-docs
```

The command prints the workspace id. Store it in the repository's
`.quillpath/config.json` so later commands do not need the `--workspace` flag:

```json
{
  "workspace": "ws_9f3c1a",
  "project": "quillpath-docs"
}
```

### One workspace or several

Use one workspace per product with a documentation site worth versioning separately.
Unrelated products in one workspace make permissions hard to reason about and cause
accidental cross-publishing when someone copies a deploy step.

## Environments

An environment is a named target that can receive a published build. Every workspace
starts with two:

| Environment | Who looks at it | Promotion |
| --- | --- | --- |
| `preview` | Authors and reviewers | Automatic on every push |
| `production` | Customers | Manual, or on merge to the release branch |

Preview builds are addressable and disposable. Production builds are the ones with
search engines pointed at them, so they get the custom domain and the redirect
rules.

### Pinning an environment to a version set

An environment can be pinned to a version set, which is how `stable` keeps serving
`v2.4` while `next` publishes the in-progress `v2.5` guides:

```bash
quillpath envs pin production --version stable
quillpath envs pin preview --version next
```

## Members and roles

Three roles cover the cases that matter:

- **Owner** — billing, workspace deletion, domain moves.
- **Editor** — publish to any environment, manage domains.
- **Viewer** — read unpublished preview builds, change nothing.

Add a teammate with the narrowest role that lets them work:

```bash
quillpath members add sam@acme.dev --role editor
```

Roles are enforced on the server for every request, not only in the dashboard. A
viewer who crafts a publish request by hand receives a 403, not a silent success.

## Deleting a workspace

Deleting a workspace removes its domains and environments and revokes every token
issued for it. Published snapshots that were already deployed to a static host are
not touched — if you need those gone, remove them from the host first.
