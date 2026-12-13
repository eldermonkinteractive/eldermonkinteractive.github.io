import { initCursor } from './cursor';
import { initReveal, initCounters } from './reveal';
import { initParallax } from './parallax';
import { initTilt, initSpotlight, initProcess, initNav } from './interactions';
import { initContact } from './contact';
import { reducedMotion } from './motion';

initNav();
initCursor();
initReveal();
initCounters();
initTilt();
initSpotlight();
initProcess();
initContact();
if (!reducedMotion()) initParallax();

requestAnimationFrame(() => document.body.classList.add('is-loaded'));

// Game section backdrops (lazy, only if present)
const asciiBand = document.querySelector<HTMLCanvasElement>('[data-ascii-band]');
if (asciiBand) {
  const focus = asciiBand.closest('.game')?.querySelector<HTMLElement>('.game__media');
  import('./ascii-band').then((m) => m.initAsciiBand(asciiBand, focus));
}
const chessBand = document.querySelector<HTMLCanvasElement>('[data-chess-band]');
if (chessBand) {
  const side = chessBand.closest('.game--flip') ? 'right' : 'left';
  import('./chess-band').then((m) => m.initChessBand(chessBand, side));
}

// Hero 3D object: load three.js only when there is a canvas for it.
const canvas = document.querySelector<HTMLCanvasElement>('[data-scene]');
if (canvas) {
  const start = () => import('./scene').then((m) => m.initScene(canvas)).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 1200 });
  else setTimeout(start, 300);
}
