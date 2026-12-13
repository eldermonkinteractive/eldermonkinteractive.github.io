import { finePointer, reducedMotion } from './motion';

/** 3D tilt + glare on game art, with inner layers parallaxing by data-tilt-depth. */
export function initTilt(): void {
  if (!finePointer() || reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
    const layers = [...card.querySelectorAll<HTMLElement>('[data-tilt-depth]')];
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${x * 10}deg`);
      card.style.setProperty('--rx', `${-y * 10}deg`);
      card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
      for (const l of layers) {
        const d = Number(l.dataset.tiltDepth);
        l.style.transform = `translate3d(${-x * d}px, ${-y * d}px, 0)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      for (const l of layers) l.style.transform = '';
    });
  });
}

/** Mouse-follow spotlight inside cards. */
export function initSpotlight(): void {
  if (!finePointer()) return;
  document.querySelectorAll<HTMLElement>('[data-spotlight] > *').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

/** Process timeline line fills as the section scrolls through the viewport. */
export function initProcess(): void {
  const track = document.querySelector<HTMLElement>('[data-process]');
  if (!track) return;
  const update = () => {
    const r = track.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
    track.style.setProperty('--progress', p.toFixed(3));
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/** Nav: solid on scroll, hides on scroll down, mobile menu toggle. */
export function initNav(): void {
  const root = document.documentElement;
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
  let last = 0;

  const onScroll = () => {
    const y = window.scrollY;
    root.classList.toggle('nav-scrolled', y > 40);
    const menuOpen = root.classList.contains('menu-open');
    root.classList.toggle('nav-hidden', !menuOpen && y > 500 && y > last);
    last = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setOpen = (open: boolean) => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    root.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle?.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) setOpen(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}
