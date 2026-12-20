# Install

Quillpath is a single Node.js project. There is **one** package manager in this
repository: **npm** (see `package-lock.json`). Do not mix in yarn or pnpm.

## 1. Prerequisites (installed by you, not by any script)

| Requirement | Version | Check |
| --- | --- | --- |
| Node.js | **22.23 or newer** (Astro 7 requires it) | `node --version` |
| npm | 10 or newer (ships with Node) | `npm --version` |
| A C toolchain | not needed in practice — `better-sqlite3` ships prebuilt binaries for Node 22 on Linux, macOS and Windows | — |

No database server, no Redis, no cloud account and no API keys are required. The portal
runs entirely offline once dependencies are installed.

## 2. Install dependencies

```bash
npm install --no-audit --no-fund
```

Or run the installer, which does the same thing plus env setup and seeding:

```bash
sh install.sh
```

`install.sh` is unprivileged, non-interactive and idempotent. It installs npm
dependencies only — it never uses `sudo`, never touches system packages, and it
**exits** without starting a server.

## 3. Create the schema and seed the demo data

This step is its own command, and it exits:

```bash
npm run seed
```

It creates `data/quillpath.db` with the `users`, `sessions`, `bookmarks`,
`reading_progress` and `notes` tables (all `IF NOT EXISTS`), creates the demo account, and
inserts the sample bookmarks / reading positions / notes once (guarded by a flag row, so
re-running is a no-op).

You can skip this step: the same bootstrap runs on the normal boot path, so a clone with
no `data/` directory boots into a seeded app.

## 4. Run it in development

```bash
npm run dev
```

The server binds `0.0.0.0` and reads `PORT` (default **4321**):

```
astro  v7.4.13 ready
┃ Local    http://localhost:4321/
```

Open <http://localhost:4321>. Sign in at `/signin` with the demo account:

| Email | Role | Password |
| --- | --- | --- |
| cenius@cenius.ai | Owner (full access) | cenius |

## 5. Run the tests

```bash
npm test
```

The suite is self-contained: it uses temporary SQLite files, binds the dev server on a
spare port for the HTTP contract tests, and needs no network.

## 6. Production build (optional)

```bash
npm run build           # → dist/
npm run start:production
```

`dist/server/entry.mjs` is the standalone Node server; it honours `HOST` and `PORT` and
creates + seeds the database on first boot, exactly like the dev server.

## Environment variables

Everything is optional; `.env.example` documents the complete set and every value has a
working in-code default.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `4321` | Port the server binds |
| `QUILLPATH_DB` | `data/quillpath.db` | SQLite file (relative to the project root) |
| `QUILLPATH_COOKIE_SECURE` | `false` | Set to `true` only when serving over HTTPS |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | Canonical origin for metadata |

There is no session-signing secret to configure: sessions are opaque random tokens stored
as rows in SQLite, so nothing is signed and nothing needs rotating.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Node.js 22.23 or newer is required` | Old Node | Upgrade Node, then re-run `npm install` |
| `EADDRINUSE` | Port already taken | `PORT=4322 npm run dev` |
| Sign-in says the password is wrong | Stale database from an older seed | `rm -rf data/quillpath.db* && npm run seed` |
| Empty dashboard | Signed into a fresh account | `npm run seed` seeds the sample records |
| Styles look unstyled | CSS asset blocked | Do not add a proxy that rewrites `/ _astro` paths |
