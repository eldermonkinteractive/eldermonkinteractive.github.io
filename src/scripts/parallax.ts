import { finePointer, lerp } from './motion';

/** Hero depth layers: drift with the pointer and scroll at different speeds. */
export function initParallax(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const layers = [...hero.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({
    el,
    depth: Number(el.dataset.depth) || 0,
  }));

  let px = 0, py = 0, cx = 0, cy = 0, sy = 0;
  let visible = true;

  if (finePointer()) {
    window.addEventListener('pointermove', (e) => {
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }
  window.addEventListener('scroll', () => { sy = window.scrollY; }, { passive: true });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);

  const tick = () => {
    if (visible) {
      cx = lerp(cx, px, 0.06);
      cy = lerp(cy, py, 0.06);
      for (const { el, depth } of layers) {
        const tx = -cx * depth * 120;
        const ty = -cy * depth * 120 + sy * depth * 0.9;
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
}
