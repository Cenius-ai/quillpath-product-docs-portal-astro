---
title: "Custom domains"
section: "Guides"
order: 2
description: "Point a hostname at a published portal, issue certificates and keep redirects working across domains."
---

By default a published portal is reachable at a Quillpath subdomain. Most teams put
it on a hostname their customers already trust, such as `docs.acme.dev`. This guide
covers the DNS records, verification and certificate handling.

## Before you begin

- You control DNS for the domain.
- The workspace has at least one successful production publish.
- You know which environment the domain should serve — usually `production`.

## Add the hostname

```bash
quillpath domains add docs.acme.dev --env production
```

The command prints the DNS records to create. Verification runs in the background
and the command exits immediately; use `quillpath domains status` to follow along.

### DNS records

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `docs` | `edge.quillpath.dev` |
| TXT | `_quillpath-verify.docs` | `qp_verify=8d2c9a...` |

The TXT record proves you control the name; keep it in place. Removing it does not
break an existing certificate, but it does block re-verification after a certificate
expiry.

> An apex domain (`acme.dev`) cannot be a CNAME. Use the `ALIAS` or `ANAME` record
> your DNS provider offers, or a `A` record pointing at the addresses printed by the
> `domains add` command.

## Certificates

Certificates are issued automatically once verification passes — typically within a
minute. Renewal happens 30 days before expiry, without any action from you.

If issuance fails, the reasons are almost always one of:

- The TXT record is missing or still propagating.
- A `CAA` record on the domain does not permit the issuing authority.
- The hostname still points at an old provider, so the challenge cannot reach us.

`quillpath domains status docs.acme.dev` prints the last failed challenge with the
exact record it looked for.

## Redirects between domains

Moving from `docs.acme.dev` to `docs.acme.io` is two steps, in this order:

1. Add the new hostname and verify it.
2. Add a redirect from the old hostname to the new one.

```bash
quillpath domains add docs.acme.io --env production
quillpath redirects add docs.acme.dev docs.acme.io --status 308 --keep-path
```

`--keep-path` preserves the path, so `docs.acme.dev/docs/stable/publishing`
redirects to the same page on the new host. A 308 is permanent and preserves the
method; use 307 while you are still testing.

### Redirect chains

Keep redirect chains to one hop. A chain of three redirects shows up in analytics as
a slow site and can be dropped by some clients. When you move twice, update the
original redirect rather than stacking a new one.

## Serve two hostnames at once

A single environment can serve several hostnames; each is verified independently and
each gets its own certificate. This is how a product with regional domains
(`docs.acme.dev` and `docs.acme.co.uk`) serves the same content without duplicating
builds.

Do not point two hostnames at two different environments and expect them to stay
identical. They will not: preview and production publish at different times.
