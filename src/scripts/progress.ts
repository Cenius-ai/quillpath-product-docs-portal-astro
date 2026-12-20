/**
 * Reading thread: a 2px accent line pinned to the top of the viewport that
 * tracks how far through the page the reader is. On a guide page while signed
 * in it also persists reading position, throttled, one row per guide+version.
 */

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const thread = document.querySelector<HTMLElement>('[data-progress-thread]');
const body = document.body;
const version = body.dataset.docVersion ?? '';
const slug = body.dataset.docSlug ?? '';
const signedIn = body.dataset.signedIn === 'true';
const savedPercent = Number(body.dataset.savedPercent ?? '0');

function scrollPercent(): number {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  return Math.round(clamp((window.scrollY / scrollable) * 100, 0, 100));
}

function paint(): void {
  if (!thread) return;
  thread.style.width = `${scrollPercent()}%`;
}

function persist(percent: number): void {
  if (!signedIn || version === '' || slug === '') return;
  void fetch('/api/progress', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ docVersion: version, docSlug: slug, percent }),
    keepalive: true,
  }).catch(() => {
    // Offline or aborted: the next scroll schedules another save.
  });
}

let lastSaved = Number.isFinite(savedPercent) ? savedPercent : 0;
let saveTimer = 0;
let frame = 0;

function onScroll(): void {
  if (frame !== 0) return;
  frame = window.requestAnimationFrame(() => {
    frame = 0;
    paint();
  });

  if (!signedIn || version === '' || slug === '') return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const percent = scrollPercent();
    if (Math.abs(percent - lastSaved) < 2) return;
    lastSaved = percent;
    persist(percent);
  }, 1200);
}

if (thread) {
  paint();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', paint, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && signedIn && version !== '' && slug !== '') {
      persist(scrollPercent());
    }
  });
}
