/**
 * On-this-page outline: highlights the section the reader is currently in.
 * Uses IntersectionObserver with a top band so a heading counts as "current"
 * as soon as it reaches the reading line, not only when it fills the viewport.
 */

const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
if (links.length > 0) {
  const targets = links
    .map((link) => {
      const id = link.hash.slice(1);
      const heading = id ? document.getElementById(id) : null;
      return heading ? { link, heading } : null;
    })
    .filter((entry): entry is { link: HTMLAnchorElement; heading: HTMLElement } => entry !== null);

  const setActive = (id: string): void => {
    for (const link of links) {
      link.classList.toggle('is-active', link.hash === `#${id}`);
      if (link.hash === `#${id}`) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  if (targets.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (entering[0]) setActive(entering[0].target.id);
      },
      { rootMargin: '-72px 0px -65% 0px', threshold: [0, 1] },
    );

    for (const target of targets) observer.observe(target.heading);
    setActive(targets[0]!.heading.id);

    for (const link of links) {
      link.addEventListener('click', () => setActive(link.hash.slice(1)));
    }
  }
}
