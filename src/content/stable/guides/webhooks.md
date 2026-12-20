---
title: "Webhooks"
section: "Guides"
order: 3
description: "Receive a signed call when a build publishes, verify the signature and handle retries idempotently."
---

Webhooks let another system react to a publish: rebuild a search index, post to a
release channel, or invalidate a cache. Quillpath sends a signed `POST` to an HTTPS
endpoint you control.

## Register an endpoint

```bash
quillpath webhooks add https://api.acme.dev/hooks/quillpath \
  --events publish.succeeded,publish.failed
```

The command prints a signing secret exactly once:

```text
endpoint  wh_2f81
events    publish.succeeded, publish.failed
secret    whsec_5c1f8b7a0e2d4a6b9c3f1d8e7a2b4c60
```

Store it in your secrets manager. Quillpath keeps only a hash and cannot show it
again.

## Verify the signature

Every request carries `Quillpath-Signature`, an HMAC-SHA256 of
`<timestamp>.<raw body>` keyed with your secret:

```text
Quillpath-Signature: t=1752576000,v1=7b1f0c...
```

Verification, in order:

1. Read the **raw** body. A parsed-and-re-serialised body will not match.
2. Recompute the HMAC over `timestamp + "." + rawBody`.
3. Compare with a constant-time function.
4. Reject timestamps older than five minutes.

```js
const expected = crypto
  .createHmac('sha256', secret)
  .update(`${timestamp}.${rawBody}`)
  .digest('hex');
const ok = crypto.timingSafeEqual(
  Buffer.from(expected, 'hex'),
  Buffer.from(received, 'hex'),
);
```

The timestamp step is what stops a captured request from being replayed later.

## Event payloads

A publish event looks like this:

```json
{
  "id": "evt_91c4",
  "type": "publish.succeeded",
  "created": "2025-07-15T09:14:02Z",
  "data": {
    "workspace": "ws_9f3c1a",
    "environment": "production",
    "artifact": "art_71c4",
    "versionSet": "stable",
    "guides": 10,
    "url": "https://docs.acme.dev"
  }
}
```

`id` is stable across retries. Use it as an idempotency key so a retried delivery
does not trigger a second index rebuild.

## Retries and failures

A delivery succeeds when your endpoint answers `2xx` within 10 seconds.

| Attempt | Delay after failure |
| --- | --- |
| 1 | immediate |
| 2 | 30 seconds |
| 3 | 5 minutes |
| 4 | 30 minutes |
| 5 | 2 hours |

After five failures the delivery is dead-lettered and the endpoint is marked
degraded. Degraded endpoints keep receiving events, but `quillpath webhooks status`
will show a warning until one delivery succeeds.

Return `2xx` only after you have durably accepted the event. A `200` returned before
the work is queued is how events get lost.

## Test locally

Forward events to a machine you are developing on:

```bash
quillpath webhooks tail --forward http://localhost:3000/hooks/quillpath
```

`tail` prints events as they happen and `--forward` delivers them with a valid
signature computed from your endpoint's secret, so your verification code runs
against real traffic.
