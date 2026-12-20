/**
 * Command palette (⌘K / Ctrl+K) and the two small chrome behaviours: the mobile
 * sidebar toggle and closing an open menu on an outside click or Escape.
 */

const palette = document.querySelector<HTMLDialogElement>('[data-palette]');
const paletteInput = document.querySelector<HTMLInputElement>('[data-palette-input]');
const paletteItems = [...document.querySelectorAll<HTMLAnchorElement>('[data-palette-item]')];
const paletteEmpty = document.querySelector<HTMLElement>('[data-palette-empty]');
const openers = [...document.querySelectorAll<HTMLElement>('[data-palette-open]')];

let activeIndex = 0;

function visibleItems(): HTMLAnchorElement[] {
  return paletteItems.filter((item) => !item.parentElement?.hidden);
}

function paintSelection(): void {
  const items = visibleItems();
  items.forEach((item, index) => {
    item.setAttribute('aria-selected', String(index === activeIndex));
    if (index === activeIndex) {
      item.scrollIntoView({ block: 'nearest' });
    }
  });
}

function filter(): void {
  const query = (paletteInput?.value ?? '').trim().toLowerCase();
  let shown = 0;
  for (const item of paletteItems) {
    const haystack = item.dataset.search ?? '';
    const matches = query === '' || query.split(/\s+/).every((term) => haystack.includes(term));
    if (item.parentElement) item.parentElement.hidden = !matches;
    if (matches) shown += 1;
  }
  if (paletteEmpty) paletteEmpty.hidden = shown !== 0;
  activeIndex = 0;
  paintSelection();
}

function openPalette(): void {
  if (!palette || palette.open) return;
  filter();
  palette.showModal();
  paletteInput?.focus();
}

function closePalette(): void {
  palette?.close();
}

if (palette && paletteItems.length > 0) {
  for (const opener of openers) {
    opener.addEventListener('click', openPalette);
  }

  paletteInput?.addEventListener('input', filter);

  palette.addEventListener('keydown', (event) => {
    const items = visibleItems();
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % items.length;
      paintSelection();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + items.length) % items.length;
      paintSelection();
    } else if (event.key === 'Enter') {
      const target = items[activeIndex] ?? items[0];
      if (target) {
        event.preventDefault();
        window.location.assign(target.href);
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    const isShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (isShortcut) {
      event.preventDefault();
      if (palette.open) {
        closePalette();
      } else {
        openPalette();
      }
    }
  });
}

/* ------------------------------------------------------- mobile sidebar */

const sidebar = document.querySelector<HTMLElement>('[data-sidebar]');
const sidebarToggle = document.querySelector<HTMLButtonElement>('[data-sidebar-toggle]');

if (sidebar && sidebarToggle) {
  sidebarToggle.addEventListener('click', () => {
    const open = sidebar.dataset.open === 'true';
    sidebar.dataset.open = String(!open);
    sidebarToggle.setAttribute('aria-expanded', String(!open));
  });
}

/* ------------------------------------------- dismiss open menus politely */

document.addEventListener('click', (event) => {
  const target = event.target as Node | null;
  for (const details of document.querySelectorAll<HTMLDetailsElement>('details[open]')) {
    if (target && !details.contains(target)) details.open = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  for (const details of document.querySelectorAll<HTMLDetailsElement>('details[open]')) {
    details.open = false;
    details.querySelector<HTMLElement>('summary')?.focus();
  }
});
