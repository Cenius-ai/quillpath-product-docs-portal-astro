# Using Quillpath

A walkthrough of the running portal, in the order a reader meets it.

## 1. The documentation home

`/` lists both documentation sets with their guide counts, a "start here" trio
(Introduction, Quickstart, Publishing), every section of both sets as a dense list, and a
table showing how the two sets line up. If you are signed in, a **Continue reading** block
appears with your last positions and a progress bar for each.

## 2. Reading a guide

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

## 3. Switching versions

Use the version dropdown at the top of the sidebar.

- Reading `/docs/stable/quickstart` and choosing **Next** lands on
  `/docs/next/quickstart`.
- A guide that only exists in one set (for example the stable set's *Search index*, or the
  next set's *Automation*) sends you to that set's introduction instead of a 404.

The version is always in the URL, so a shared link carries the set it was read in.
Bookmarks and reading progress are tracked **per set**, because the two pages make
different claims.

## 4. Signing in

Open `/signin` from the header. The card shows the demo credentials and a **Use demo
credentials** button:

| Email | Role | Password |
| --- | --- | --- |
| cenius@cenius.ai | Owner (full access) | cenius |

Wrong credentials produce one message — “Email or password is incorrect.” — and your typed
email stays in the field. The session is an httpOnly cookie, so a reload keeps you signed
in. After signing in you land on the page you came from, or the dashboard.

## 5. Bookmarks

On any guide press **Bookmark**. The button switches to **Bookmarked** without a reload and
stays that way after one. Press it again to remove the bookmark. Clicking twice quickly
cannot create two rows: the request handler is guarded and the table has a unique key.

Signed out, the same control is a link to sign in and returns you to the guide afterwards.

## 6. Reading progress

Scroll a guide while signed in. After you stop, the percentage is saved (throttled, one
row per user + guide + set) and the guide header shows **Saved position 46%** the next time
you open it. Signed out, the thread still tracks your scroll but nothing is sent.

## 7. Private notes

Each guide has a **Private notes** panel below the article:

- Write a note and press **Save note**. It appears immediately and survives a reload.
- **Edit** opens the note in place; **Save changes** writes it, **Cancel** discards the edit.
- **Delete** asks first, then removes it.
- An empty note or one over 2000 characters shows the message at the field, keeps your
  text, and nothing is written.
- Notes are scoped to the guide *and* the version set, and only you can see them.

## 8. The dashboard

`/dashboard` (sign-in required) shows three panels with counts:

- **Bookmarks** — guide title, set, section and when it was saved; **Remove** deletes it in
  place.
- **Reading progress** — title, set, when you last read it, a progress bar and the
  percentage. No delete: progress follows your reading.
- **Private notes** — the note's opening text, its guide and when it was updated;
  **Delete** removes it.

Each panel has its own empty state with a link back into the docs, so a new account still
looks intentional. Removing an item fades the row out only after the server confirms the
delete; a failure shows an inline message and leaves the row where it was.

## 9. Keyboard and small screens

- **⌘K / Ctrl+K** (or the search button in the header) opens the command palette: type to
  filter every guide in both sets, arrow keys to move, Enter to open, Esc to close.
- The version dropdown opens with Enter or Space and closes on Escape.
- Below 900px the sidebar collapses behind a **Browse guides** button and the
  on-this-page outline is hidden, so the article uses the full width without horizontal
  scrolling.
