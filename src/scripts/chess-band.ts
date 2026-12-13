import { reducedMotion } from './motion';

/**
 * CrumbleChess backdrop: chess pieces fall onto the board, settle, then
 * disintegrate into drifting dust ("snap"), sweeping from one side to the other.
 * Each piece is rasterised once to an offscreen canvas and sampled into particles.
 */

const GLYPHS = ['♚', '♛', '♜', '♝', '♞', '♟'];
const STEP = 3; // particle spacing in CSS px

interface Particle {
  x: number; y: number; // offset inside the piece
  vx: number; vy: number;
  delay: number; // seconds after the snap starts
  a: number; // alpha
}
interface Piece {
  x: number; y: number; // current position (top-left of sprite)
  targetY: number;
  vy: number;
  rot: number; vr: number;
  size: number;
  color: string;
  state: 'fall' | 'rest' | 'snap';
  t: number; // time in the current state
  rest: number;
  sprite: HTMLCanvasElement;
  particles: Particle[];
}

/** focusSide: which half the card art is on; most pieces land there, away from the text. */
export function initChessBand(canvas: HTMLCanvasElement, focusSide: 'left' | 'right' = 'right'): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const css = getComputedStyle(document.documentElement);
  const paper = css.getPropertyValue('--paper').trim();
  const sec = css.getPropertyValue('--secondary-lite').trim();
  const prim = css.getPropertyValue('--primary').trim();
  const colours = [paper, paper, sec, prim];

  let W = 0, H = 0, dpr = 1;
  let pieces: Piece[] = [];
  let spawnIn = 0;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  function makeSprite(glyph: string, size: number, color: string) {
    const c = document.createElement('canvas');
    const s = Math.ceil(size * 1.25);
    c.width = s;
    c.height = s;
    const g = c.getContext('2d')!;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${size}px "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", serif`;
    g.fillText(glyph, s / 2, s / 2 + size * 0.05);
    return c;
  }

  function sample(sprite: HTMLCanvasElement): Particle[] {
    const g = sprite.getContext('2d')!;
    const { data, width, height } = g.getImageData(0, 0, sprite.width, sprite.height);
    const out: Particle[] = [];
    for (let y = 0; y < height; y += STEP) {
      for (let x = 0; x < width; x += STEP) {
        if (data[(y * width + x) * 4 + 3] > 120) {
          out.push({
            x, y,
            vx: rnd(18, 60),
            vy: rnd(-34, -6),
            // sweep: left side goes first, with noise for a ragged edge
            delay: (x / width) * 0.9 + (1 - y / height) * 0.25 + rnd(0, 0.35),
            a: 1,
          });
        }
      }
    }
    return out;
  }

  function spawn() {
    const size = rnd(54, 110);
    const color = colours[Math.floor(Math.random() * colours.length)];
    const sprite = makeSprite(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], size, color);
    pieces.push({
      x: (Math.random() < 0.75 ? (focusSide === 'right' ? rnd(0.5, 0.93) : rnd(0.02, 0.45)) : rnd(0.02, 0.93)) * W,
      y: -sprite.height,
      targetY: rnd(0.35, 0.85) * H - sprite.height / 2,
      vy: rnd(40, 120),
      rot: rnd(-0.5, 0.5),
      vr: rnd(-1.4, 1.4),
      size,
      color,
      state: 'fall',
      t: 0,
      rest: rnd(0.4, 1.4),
      sprite,
      particles: [],
    });
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function step(dt: number) {
    spawnIn -= dt;
    const max = Math.max(4, Math.round(W / 260));
    if (spawnIn <= 0 && pieces.length < max) {
      spawn();
      spawnIn = rnd(0.5, 1.3);
    }
    for (const p of pieces) {
      p.t += dt;
      if (p.state === 'fall') {
        p.vy += 900 * dt; // gravity
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y >= p.targetY) {
          p.y = p.targetY;
          p.vy *= -0.22; // small bounce
          p.vr *= 0.3;
          if (Math.abs(p.vy) < 60) {
            p.state = 'rest';
            p.t = 0;
          }
        }
      } else if (p.state === 'rest') {
        p.rot *= 0.9;
        if (p.t > p.rest) {
          p.state = 'snap';
          p.t = 0;
          p.particles = sample(p.sprite);
        }
      } else {
        for (const q of p.particles) {
          if (p.t < q.delay) continue;
          const life = p.t - q.delay;
          // turbulent drift, like ash carried by wind
          q.vx += Math.sin((q.y + p.t * 40) * 0.05) * 30 * dt;
          q.vy += Math.cos((q.x + p.t * 30) * 0.05) * 20 * dt - 8 * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.a = Math.max(0, 1 - life / 1.3);
        }
      }
    }
    pieces = pieces.filter((p) => !(p.state === 'snap' && p.particles.every((q) => q.a <= 0)));
  }

  function draw() {
    ctx!.clearRect(0, 0, W, H);
    for (const p of pieces) {
      const s = p.sprite.width;
      if (p.state !== 'snap') {
        // shadow on the board while falling
        const k = Math.min(1, Math.max(0, 1 - (p.targetY - p.y) / H));
        ctx!.globalAlpha = 0.25 * k;
        ctx!.fillStyle = '#000';
        ctx!.beginPath();
        ctx!.ellipse(p.x + s / 2, p.targetY + s * 0.9, s * 0.32 * k, s * 0.07 * k, 0, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.globalAlpha = 1;
        ctx!.save();
        ctx!.translate(p.x + s / 2, p.y + s / 2);
        ctx!.rotate(p.rot);
        ctx!.drawImage(p.sprite, -s / 2, -s / 2);
        ctx!.restore();
      } else {
        ctx!.fillStyle = p.color;
        for (const q of p.particles) {
          if (q.a <= 0) continue;
          // unsnapped particles still sit in place, forming the remaining piece
          ctx!.globalAlpha = p.t < q.delay ? 1 : q.a;
          ctx!.fillRect(p.x + q.x, p.y + q.y, STEP - 0.6, STEP - 0.6);
        }
        ctx!.globalAlpha = 1;
      }
    }
  }

  let visible = false;
  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    if (visible) {
      step(dt);
      draw();
    }
    requestAnimationFrame(loop);
  };

  resize();
  new ResizeObserver(resize).observe(canvas);
  if (reducedMotion()) return; // static board only
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
  requestAnimationFrame(loop);
}
