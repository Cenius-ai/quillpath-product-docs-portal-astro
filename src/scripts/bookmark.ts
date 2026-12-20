/**
 * Bookmark toggle on a guide. One button, one state, duplicate-safe writes on
 * the server: clicking twice quickly cannot create two bookmarks because the
 * handler is re-entrancy guarded and the table has a UNIQUE key.
 */

const button = document.querySelector<HTMLButtonElement>('[data-bookmark-toggle]');

if (button) {
  const version = button.dataset.version ?? '';
  const slug = button.dataset.slug ?? '';
  const error = document.querySelector<HTMLElement>('[data-bookmark-error]');
  let busy = false;

  const paint = (bookmarked: boolean, id?: string): void => {
    button.setAttribute('aria-pressed', String(bookmarked));
    button.dataset.bookmarked = String(bookmarked);
    button.textContent = bookmarked ? 'Bookmarked' : 'Bookmark';
    if (id) {
      button.dataset.bookmarkId = id;
    } else {
      delete button.dataset.bookmarkId;
    }
  };

  paint(button.dataset.bookmarked === 'true', button.dataset.bookmarkId);

  const fail = (message: string): void => {
    if (!error) return;
    error.textContent = message;
    error.hidden = false;
  };

  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    if (error) error.hidden = true;

    const bookmarked = button.dataset.bookmarked === 'true';
    const id = button.dataset.bookmarkId;

    try {
      if (bookmarked && id) {
        const response = await fetch(`/api/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Could not remove the bookmark.');
        paint(false);
      } else if (bookmarked) {
        paint(false);
      } else {
        const response = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ docVersion: version, docSlug: slug }),
        });
        const payload: { bookmark?: { id: string }; error?: string } = await response
          .json()
          .catch(() => ({}));
        if (!response.ok) throw new Error(payload.error ?? 'Could not save the bookmark.');
        paint(true, payload.bookmark?.id);
      }
    } catch (cause) {
      fail(cause instanceof Error ? cause.message : 'Could not update your bookmark.');
    } finally {
      busy = false;
      button.disabled = false;
    }
  });
}
