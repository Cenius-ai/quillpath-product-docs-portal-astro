---
title: "Webhooks"
section: "Guides"
order: 3
description: "2.5 webhook events, signature versioning and delivery guarantees that survive a failing endpoint."
---

> **Changed in 2.5** — payloads carry `channel` instead of `versionSet`, signatures
> gain a `v2` scheme, and endpoints can filter by channel.

Webhooks tell another system that something happened: a build published, an
environment was promoted, an endpoint started failing. 2.5 keeps the delivery model
and changes the payload shape.

## Events in 2.5

| Event | Fires when |
| --- | --- |
| `publish.succeeded` | An artifact was built from a channel |
| `publish.failed` | Validation or render failed |
| `promote.succeeded` | An artifact became current on an environment |
| `promote.pending` | A promotion is waiting for approval |
| `endpoint.degraded` | An endpoint has failed five consecutive deliveries |

```json
{
  "id": "evt_4d2e",
  "type": "promote.succeeded",
  "created": "2025-07-15T10:02:11Z",
  "data": {
    "workspace": "ws_9f3c1a",
    "environment": "production",
    "artifact": "art_8b21",
    "channel": "stable",
    "guides": 10,
    "url": "https://docs.acme.dev"
  }
}
```

### Filter by channel

An endpoint that only cares about production promotions no longer needs to filter in
code:

```bash
quillpath webhooks add https://api.acme.dev/hooks/quillpath \
  --events promote.succeeded --channel stable
```

Filters are applied before delivery, so a filtered event never counts against your
retry budget.

## Signature v2

The `v2` scheme signs the timestamp, the event id and the body:

```text
Quillpath-Signature: t=1752577200,id=evt_4d2e,v2=1c9a7f...
```

Computing it:

```js
const signed = `${timestamp}.${eventId}.${rawBody}`;
const expected = crypto.createHmac('sha256', secret).update(signed).digest('hex');
```

Including the event id in the signed string is what makes idempotency verifiable: a
replay with a different id fails the check even if the body is identical.

`v1` signatures are still emitted until 2.6 so endpoints can migrate without a
coordinated switch. Verify `v2` when present, fall back to `v1`, and log which one
you used so you can see the migration finish.

## Delivery guarantees

Delivery is **at least once**, ordered per endpoint for a given workspace.

- Retries: 30s, 5m, 30m, 2h, 6h.
- A delivery succeeds on any `2xx` within 10 seconds.
- After five failures the event is dead-lettered and the endpoint is marked degraded.
- Dead-lettered events can be replayed in bulk for 7 days:
  `quillpath webhooks replay --since 2025-07-14`.

Because delivery can repeat, handlers must be idempotent on `id`. Store processed
event ids; skip a repeat.

## Local development

```bash
quillpath webhooks tail --forward http://localhost:3000/hooks/quillpath
```

`tail` streams live events and `--forward` signs them with the endpoint's real secret,
so your verification code is exercised rather than mocked.

## Endpoint hygiene

- Answer fast. Queue the work and return `2xx`; a slow handler looks like a failure.
- Return `2xx` only after durable acceptance. A `200` before queueing loses events.
- Inspect the signature before parsing the body. Parsing first means attacker bytes
  reach your parser and your HMAC check compares the wrong buffer.
- Alert on `endpoint.degraded`. It is the earliest signal that deliveries are failing.
