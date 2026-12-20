# Quillpath Product Docs Portal — complete Astro documentation site example app

A Astro documentation site, open-source and ready to self-host: that's **Quillpath Product Docs Portal**. Quillpath is an open-source documentation portal built on Astro with content collections: every guide is an authored Markdown file, and the site renders a sectioned sidebar, a Stable/Next version dropdown, an on-this-…. Quillpath Product Docs Portal ships complete — source, design assets, seed data — under the Apache-2.0 license; no cloud account needed. [Remix Quillpath Product Docs Portal on cenius.ai](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro) for a custom build.


[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE) ![Stack](https://img.shields.io/badge/Stack-Astro-3b82f6) [![Built with cenius.ai](https://img.shields.io/badge/Built%20with-cenius.ai-8b5cf6)](https://cenius.ai)

[![Open in cenius.ai](https://img.shields.io/badge/▶%20Open%20%26%20edit%20in-cenius.ai-8b5cf6?style=for-the-badge)](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro)

> **▶ [Open & edit in cenius.ai](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro)** — one click to an editable workspace: describe changes in plain English, get an instant preview, one-click deploy and host. Modifications made on the platform come with full rebrand & relicense rights.

_Local clone? See [Quick start](#quick-start) below. cenius.ai is the zero-setup path._

## Demo

![Quillpath Product Docs Portal — documentation site](.github/media/poster.png)

![Quillpath Product Docs Portal demo — documentation site built with Astro](.github/media/hero_flagship.gif)

▶ **[Video walkthrough](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro)** — see the app in action on the cenius.ai project page · [MP4 file](.github/media/demo.mp4)

## Screenshots

<img src=".github/media/shot-1.png" width="32%" alt="Quillpath Product Docs Portal documentation site screenshot 1"/> <img src=".github/media/shot-2.png" width="32%" alt="Quillpath Product Docs Portal documentation site screenshot 2"/> <img src=".github/media/shot-3.png" width="32%" alt="Quillpath Product Docs Portal documentation site screenshot 3"/>

## Usage guide

A walkthrough of the running portal, in the order a reader meets it.

### 1. The documentation home

`/` lists both documentation sets with their guide counts, a "start here" trio
(Introduction, Quickstart, Publishing), every section of both sets as a dense list, and a
table showing how the two sets line up. If you are signed in, a **Continue reading** block
appears with your last positions and a progress bar for each.

### 2. Reading a guide

Open `/docs/stable/quickstart`. The page has three columns on a wide screen:

- **Sidebar (left):** the version switcher, then every section of the current set with its
  guides. The guide you are reading is highlighted. The sidebar scrolls on its own, so a
  long article never pushes it away.
- **Article (middle):** title, description, reading time, the bookmark toggle, the
  rendered Markdown, then the private notes panel and the previous/next cards.
- **On this page (right):** every `##` and `###` heading. Click one to jump to it; the
  entry for the section you are in is highlighted as you scroll. It disappears below
  1180px.

The 2px line across the top of the window is the reading thread — it tracks your position
through the page.

### 3. Switching versions

Use the version dropdown at the top of the sidebar.

- Reading `/docs/stable/quickstart` and choosing **Next** lands on
  `/docs/next/quickstart`.
- A guide that only exists in one set (for example the stable set's *Search index*, or the
  next set's *Automation*) sends you to that set's introduction instead of a 404.

_Full guide: [`USAGE.md`](USAGE.md)_

## Features

- Sectioned docs sidebar
- Stable / Next version dropdown
- On-this-page table of contents
- Previous / next page links
- Email/password sign-in with seeded demo account
- Bookmarks on guides
- Reading progress
- Private notes on guides
- Personal dashboard

## Quick start

```bash
./install.sh   # installs dependencies + seeds demo data
```

See [`INSTALL.md`](INSTALL.md) for full setup and usage instructions.

## Architecture

A self-contained Astro project (105 files): top-level directories include `data/`, `public/`, `scripts/`, `src/`, `tests/`. `install.sh` takes care of packages and initial data in a single pass; nothing else is required before launching. Step-by-step setup guide: [`INSTALL.md`](INSTALL.md).

## FAQ

### How do I get Quillpath Product Docs Portal running locally?

It runs entirely on your own machine. Clone, run `./install.sh`, and follow [`INSTALL.md`](INSTALL.md) — the whole stack is in this repo, no external dependencies required.

### Is there a no-code way to modify Quillpath Product Docs Portal?

The easiest route: [visit the project on cenius.ai](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro), tell the platform what to change, and collect the updated build. No source-editing needed.

### How do I customise Quillpath Product Docs Portal's branding?

Absolutely. [Open it on cenius.ai](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro) and remix it there — platform modifications come with full rebrand and relicense rights over your derivative, so the result is entirely yours.

### How is Quillpath Product Docs Portal built technically?

Astro. The full source in this repository is exactly what the app runs. Highlights include sectioned docs sidebar.

### Does the Quillpath Product Docs Portal license allow commercial use?

It is. Apache-2.0 licensing means you can build a product on it, sell it, or use it inside a company with no fees. Details: [LICENSE](LICENSE).

## License & rebranding

Released under the [Apache License 2.0](LICENSE) (© 2026 Cenius AI) — free for personal and commercial use. The Cenius name/logo are trademarks (see NOTICE).

**Need a customized version?** [Remix this app on cenius.ai](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro) — modifications made on the platform come with **full rebrand & relicense rights** over your derivative.

## Built with cenius.ai

This entire application — code, design, seeded demo data — was generated on **[cenius.ai](https://cenius.ai)** from a plain-English description.

- 🚀 [Build your own app on cenius.ai](https://cenius.ai)
- 🎛️ [Remix Quillpath Product Docs Portal on the marketplace](https://cenius.ai/marketplace/p/quillpath-product-docs-portal?ref=gh&utm_campaign=quillpath-product-docs-portal-astro) — open it in a workspace, prompt for changes, and ship your own version.

More open-source apps: [the Cenius-ai catalog](https://github.com/Cenius-ai) · [showcase index](https://github.com/Cenius-ai/showcase)
