/**
 * Dashboard row actions: removing a bookmark or deleting a note happens in
 * place, and the row only leaves the list after the server confirms the write.
 */

const DASHBOARD_ERROR_ID = 'dashboard-error';

function showDashboardError(message: string): void {
  let region = document.getElementById(DASHBOARD_ERROR_ID);
  if (!region) {
    region = document.createElement('p');
    region.id = DASHBOARD_ERROR_ID;
    region.className = 'form-alert';
    region.setAttribute('role', 'alert');
    document.querySelector('[data-dashboard]')?.prepend(region);
  }
  region.textContent = message;
  region.hidden = false;
}

function refreshCounts(): void {
  const rows = document.querySelectorAll('[data-dashboard-row]');
  const bookmarks = [...rows].filter((row) => row.getAttribute('data-dashboard-row') === 'bookmark').length;
  const notes = [...rows].filter((row) => row.getAttribute('data-dashboard-row') === 'note').length;

  const bookmarkCount = document.querySelector<HTMLElement>('[data-count-bookmarks]');
  const noteCount = document.querySelector<HTMLElement>('[data-count-notes]');
  if (bookmarkCount) bookmarkCount.textContent = String(bookmarks);
  if (noteCount) noteCount.textContent = String(notes);

  const bookmarkEmpty = document.querySelector<HTMLElement>('[data-empty-bookmarks]');
  const noteEmpty = document.querySelector<HTMLElement>('[data-empty-notes]');
  if (bookmarkEmpty) bookmarkEmpty.hidden = bookmarks !== 0;
  if (noteEmpty) noteEmpty.hidden = notes !== 0;
}

document.addEventListener('click', async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const button = target.closest<HTMLButtonElement>('[data-remove]');
  if (!button) return;

  const endpoint = button.dataset.remove ?? '';
  const row = button.closest<HTMLElement>('[data-dashboard-row]');
  if (endpoint === '' || !row) return;

  button.disabled = true;
  try {
    const response = await fetch(endpoint, { method: 'DELETE' });
    if (!response.ok) throw new Error('remove failed');
    row.remove();
    refreshCounts();
  } catch {
    showDashboardError('Could not remove that item. It is still saved — try again.');
    button.disabled = false;
  }
});
