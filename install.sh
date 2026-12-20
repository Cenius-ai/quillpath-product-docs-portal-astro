#!/usr/bin/env sh
#
# Quillpath Product Docs Portal — install.
#
# Installs project dependencies, creates the SQLite schema and seeds the demo
# account plus sample reading data. Non-interactive, idempotent, and it EXITS:
# starting the server is a separate command (`npm run dev`).
#
# POSIX sh on purpose so both `sh install.sh` and `bash install.sh` work.
set -eu
cd "$(dirname "$0")"

echo "==> Quillpath install"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js 22.23 or newer is required. See INSTALL.md." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "${NODE_MAJOR}" -lt 22 ]; then
  echo "ERROR: Node.js 22.23 or newer is required (found $(node -v)). See INSTALL.md." >&2
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "==> created .env from .env.example"
fi

echo "==> installing npm dependencies"
# node version advisory (auto-added by cenius)
if command -v node >/dev/null 2>&1; then
  _REQ_NODE="$(node -p "(require('./package.json').engines||{}).node||''" 2>/dev/null || true)"
  [ -n "$_REQ_NODE" ] && echo "-> This app requires Node $_REQ_NODE (you have $(node -v)). If install fails with EBADENGINE, upgrade Node: https://nodejs.org"
fi
npm install --no-audit --no-fund

echo "==> creating the SQLite schema and seeding demo data"
npm run seed

echo "==> install complete. Start the portal with: npm run dev"
