---
title: "Custom domains"
section: "Guides"
order: 2
description: "2.5 domain handling: per-environment hostnames, wildcard certificates and instant rollback between hosts."
---

> **Changed in 2.5** — a hostname belongs to an environment, not a workspace, and
> wildcard certificates cover `*.preview` hosts automatically.

Domains are how readers find a portal. 2.5 makes the hostname-to-environment
relationship explicit so there is no ambiguity about which build a request serves.

## Attach a hostname

```bash
quillpath domains add docs.acme.dev --env production
```

```text
hostname   docs.acme.dev
environment production
records    CNAME docs -> edge.quillpath.dev
           TXT   _quillpath-verify.docs -> qp_verify=8d2c9a...
status     pending verification
```

Verification runs in the background. `quillpath domains status docs.acme.dev` prints
the last attempt and, on failure, the exact record it looked for — which is more
useful than "verification failed".

## Preview hosts

Every workspace gets a preview host automatically:

```text
preview-quillpath.quillpath.dev
```

In 2.5 this host is covered by a wildcard certificate, so per-branch hosts work
without a certificate request per branch:

```text
feature-search.preview-quillpath.quillpath.dev
```

Branch hosts are created on first request and expire after seven days of inactivity.
They always serve the latest artifact published from that branch.

## Certificates

| Host type | Certificate |
| --- | --- |
| Custom domain | Issued per hostname, renewed 30 days before expiry |
| Preview host | Wildcard `*.preview-<workspace>` |
| Branch host | Covered by the preview wildcard |

Issuance requires the verification TXT record to be present. If a `CAA` record on the
domain restricts issuing authorities, add the one printed by `domains add` before
verifying.

## Moving an environment between hosts

Because a hostname belongs to an environment, moving a domain is two commands:

```bash
quillpath domains add docs.acme.io --env production
quillpath redirects add docs.acme.dev docs.acme.io --status 308 --keep-path
```

Rollback between hosts is the reverse: attach the old hostname back to the
environment and add the redirect the other way. Both operations take effect on the
next request — there is no DNS change for Quillpath-managed hostnames.

## Apex domains

An apex (`acme.dev`) cannot be a CNAME. Two workable options:

- An `ALIAS`/`ANAME` record if your DNS provider supports it. This is the clean
  option because it keeps the edge addresses under our control.
- `A` records pointing at the addresses printed by `domains add`. This works but
  pins you to those addresses; check the printed list after any maintenance window.

## Redirect rules

Redirects are evaluated before content is served:

```bash
quillpath redirects add docs.acme.dev/quillpath docs.acme.dev \
  --status 301 --keep-path
```

Rules support an exact path, a path prefix with `--keep-path`, and a wildcard
suffix. Keep chains to one hop: two or three stacked redirects show up in monitoring
as slow responses and are dropped by some clients.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `pending verification` never resolves | TXT record missing | Re-check the record name |
| Certificate issue fails | CAA record blocks the authority | Add the printed authority |
| Preview host 404s | No artifact published for that branch | Publish first |
| Redirect loop | Rule points at itself through a prefix | Narrow the rule's path |
