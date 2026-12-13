import { finePointer, lerp } from './motion';

/** Crosshair cursor: a precise dot plus a trailing ring with tick marks. */
export function initCursor(): void {
  const el = document.querySelector<HTMLElement>('.cursor');
  if (!el || !finePointer()) return;

  const dot = el.querySelector<HTMLElement>('.cursor__dot')!;
  const ring = el.querySelector<HTMLElement>('.cursor__ring')!;
  const label = el.querySelector<HTMLElement>('.cursor__label')!;
  document.documentElement.classList.add('has-cursor');

  let x = -100, y = -100, rx = x, ry = y;
  const interactive = 'a, button, input, textarea, select, label, [data-cursor]';

  window.addEventListener('pointermove', (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.classList.add('is-visible');
  }, { passive: true });

  document.addEventListener('pointerleave', () => el.classList.remove('is-visible'));
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));

  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest(interactive) as HTMLElement | null;
    const text = t?.dataset.cursor;
    el.classList.toggle('on-paper', !!(e.target as Element).closest('.section--paper'));
    el.classList.toggle('is-label', !!text);
    el.classList.toggle('is-hover', !!t && !text);
    if (text) label.textContent = text;
  });

  const tick = () => {
    rx = lerp(rx, x, 0.2);
    ry = lerp(ry, y, 0.2);
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}
