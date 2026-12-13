import { reducedMotion } from './motion';

/**
 * One Bit Kill backdrop: a live ASCII roguelike scene drawn edge to edge.
 * A player '@' strafes through procedurally placed rooms, enemies chase it,
 * bullets fly and enemies burst into accent-coloured particles.
 *
 * Rendered row by row (one fillText per row per colour layer) so a full-width
 * band stays cheap. Runs at ~24 fps, only while visible.
 */

interface Ent { x: number; y: number; vx: number; vy: number; }
interface Bullet extends Ent { life: number; }
interface Spark extends Ent { life: number; max: number; }

const FLOOR = ' .`:-';

export function initAsciiBand(canvas: HTMLCanvasElement, focusEl?: HTMLElement | null): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const css = getComputedStyle(document.documentElement);
  const col = (n: string) => css.getPropertyValue(n).trim();
  const paper = col('--paper');
  const accent = col('--primary');
  const accent2 = col('--secondary-lite');
  const mute = col('--mute');
  const fontFamily = css.getPropertyValue('--font-mono').trim() || 'monospace';

  const FONT_PX = 14;
  let cw = 8, ch = 15, cols = 0, rows = 0, dpr = 1;

  // layers: each a char grid; ' ' = empty
  let floor: string[][] = [], floorIn: string[][] = [], walls: string[][] = [], wallsIn: string[][] = [], ents: string[][] = [], hot: string[][] = [], hot2: string[][] = [];
  // focus area (the viewfinder) in cell coords: action happens here, drawn denser
  let fx0 = 0, fy0 = 0, fx1 = 0, fy1 = 0;
  const inFocus = (x: number, y: number) => x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1;
  let wallMap: Uint8Array = new Uint8Array(0);

  const player: Ent = { x: 0, y: 0, vx: 0, vy: 0 };
  let enemies: Ent[] = [];
  let bullets: Bullet[] = [];
  let sparks: Spark[] = [];
  let fireCd = 0;
  let time = 0;

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const grid = () => Array.from({ length: rows }, () => new Array<string>(cols).fill(' '));

  function buildDungeon() {
    wallMap = new Uint8Array(cols * rows);
    const rooms: Array<[number, number, number, number]> = [];
    for (let tries = 0; tries < 200 && rooms.length < Math.max(6, (cols * rows) / 900); tries++) {
      const w = Math.floor(rnd(14, 34));
      const h = Math.floor(rnd(7, 14));
      const x = Math.floor(rnd(1, cols - w - 1));
      const y = Math.floor(rnd(1, rows - h - 1));
      if (rooms.some(([rx, ry, rw, rh]) => x < rx + rw + 3 && x + w + 3 > rx && y < ry + rh + 2 && y + h + 2 > ry)) continue;
      rooms.push([x, y, w, h]);
    }
    const set = (x: number, y: number, v: number) => {
      if (x >= 0 && y >= 0 && x < cols && y < rows) wallMap[y * cols + x] = v;
    };
    for (const [x, y, w, h] of rooms) {
      for (let i = x; i < x + w; i++) { set(i, y, 1); set(i, y + h - 1, 1); }
      for (let j = y; j < y + h; j++) { set(x, j, 2); set(x + w - 1, j, 2); }
      // doors
      set(x + Math.floor(w / 2), y, 0);
      set(x + Math.floor(w / 2), y + h - 1, 0);
      set(x, y + Math.floor(h / 2), 0);
    }
    // corridors between consecutive rooms
    for (let r = 1; r < rooms.length; r++) {
      const [ax, ay, aw, ah] = rooms[r - 1];
      const [bx, by, bw, bh] = rooms[r];
      const x1 = ax + Math.floor(aw / 2), y1 = ay + Math.floor(ah / 2);
      const x2 = bx + Math.floor(bw / 2), y2 = by + Math.floor(bh / 2);
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) if (!wallMap[y1 * cols + x]) set(x, y1, 3);
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) if (!wallMap[y * cols + x2]) set(x2, y, 3);
    }
  }

  function spawnEnemy(): Ent {
    const side = Math.floor(Math.random() * 4);
    const x = side === 0 ? 0 : side === 1 ? cols - 1 : rnd(0, cols);
    const y = side === 2 ? 0 : side === 3 ? rows - 1 : rnd(0, rows);
    return { x, y, vx: 0, vy: 0 };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.font = `500 ${FONT_PX}px ${fontFamily}`;
    ctx!.textBaseline = 'top';
    cw = ctx!.measureText('M').width || 8;
    ch = Math.round(FONT_PX * 1.15);
    cols = Math.ceil(rect.width / cw);
    rows = Math.ceil(rect.height / ch);
    if (focusEl) {
      const f = focusEl.getBoundingClientRect();
      fx0 = Math.floor((f.left - rect.left) / cw);
      fy0 = Math.floor((f.top - rect.top) / ch);
      fx1 = Math.ceil((f.right - rect.left) / cw);
      fy1 = Math.ceil((f.bottom - rect.top) / ch);
    } else {
      fx0 = Math.floor(cols * 0.1); fx1 = Math.floor(cols * 0.45);
      fy0 = Math.floor(rows * 0.2); fy1 = Math.floor(rows * 0.8);
    }
    buildDungeon();
    player.x = (fx0 + fx1) / 2;
    player.y = (fy0 + fy1) / 2;
    enemies = Array.from({ length: Math.max(10, Math.floor(cols / 16)) }, spawnEnemy);
    bullets = [];
    sparks = [];
  }

  function step(dt: number) {
    time += dt;
    // player: smooth figure-eight patrol, biased to the left half (text sits on the right)
    const mx = (fx0 + fx1) / 2, my = (fy0 + fy1) / 2;
    const tx = mx + (fx1 - fx0) * 0.32 * Math.sin(time * 0.45);
    const ty = my + (fy1 - fy0) * 0.3 * Math.sin(time * 0.9);
    player.vx = (tx - player.x) * 1.6;
    player.vy = (ty - player.y) * 1.6;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    for (const e of enemies) {
      const dx = player.x - e.x, dy = (player.y - e.y) * 2;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 7 + Math.sin(time + e.x) * 2;
      e.vx = (dx / d) * sp + Math.sin(time * 3 + e.y) * 3;
      e.vy = ((dy / d) * sp) / 2;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (Math.hypot(player.x - e.x, (player.y - e.y) * 2) < 2.5) Object.assign(e, spawnEnemy());
    }

    fireCd -= dt;
    if (fireCd <= 0 && enemies.length) {
      fireCd = 0.18;
      let best = enemies[0], bd = Infinity;
      for (const e of enemies) {
        const d = Math.hypot(e.x - player.x, (e.y - player.y) * 2);
        if (d < bd) { bd = d; best = e; }
      }
      const dx = best.x - player.x, dy = (best.y - player.y) * 2;
      const d = Math.hypot(dx, dy) || 1;
      bullets.push({ x: player.x, y: player.y, vx: (dx / d) * 70, vy: ((dy / d) * 70) / 2, life: 1.4 });
    }

    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      for (const e of enemies) {
        if (Math.abs(e.x - b.x) < 1.4 && Math.abs(e.y - b.y) < 0.9) {
          b.life = 0;
          for (let i = 0; i < 14; i++) {
            const a = Math.random() * Math.PI * 2, s = rnd(6, 26);
            sparks.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: (Math.sin(a) * s) / 2, life: 0, max: rnd(0.4, 0.9) });
          }
          Object.assign(e, spawnEnemy());
          break;
        }
      }
    }
    bullets = bullets.filter((b) => b.life > 0 && b.x >= 0 && b.x < cols && b.y >= 0 && b.y < rows);
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      s.life += dt;
    }
    sparks = sparks.filter((s) => s.life < s.max);
  }

  function put(layer: string[][], x: number, y: number, c: string) {
    const xi = Math.round(x), yi = Math.round(y);
    if (xi >= 0 && yi >= 0 && xi < cols && yi < rows) layer[yi][xi] = c;
  }

  function compose() {
    floor = grid(); floorIn = grid(); walls = grid(); wallsIn = grid(); ents = grid(); hot = grid(); hot2 = grid();
    const t = Math.floor(time * 6);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const w = wallMap[y * cols + x];
        const f = inFocus(x, y);
        if (w === 1 || w === 2) (f ? wallsIn : walls)[y][x] = '#';
        else if (w === 3) (f ? floorIn : floor)[y][x] = '.';
        else {
          const h = Math.sin(x * 12.9898 + y * 78.233 + (((x * 7 + y * 13 + t) % 97) === 0 ? 1 : 0)) * 43758.5453;
          const n = h - Math.floor(h);
          const th = f ? 0.55 : 0.72;
          if (n > th) (f ? floorIn : floor)[y][x] = FLOOR[1 + (Math.floor((n - th) * 30) % (FLOOR.length - 1))];
        }
      }
    }
    const blink = Math.floor(time * 4) % 2;
    for (const e of enemies) {
      put(ents, e.x - 1, e.y, '[');
      put(hot2, e.x, e.y, blink ? 'x' : '+');
      put(ents, e.x + 1, e.y, ']');
      put(ents, e.x - 1, e.y - 1, '/');
      put(ents, e.x, e.y - 1, blink ? 'v' : 'w');
      put(ents, e.x + 1, e.y - 1, '\\');
    }
    for (const b of bullets) put(hot, b.x, b.y, Math.abs(b.vx) > Math.abs(b.vy) * 2 ? '-' : '*');
    for (const s of sparks) put(hot, s.x, s.y, s.life / s.max < 0.4 ? '*' : s.life / s.max < 0.75 ? '+' : '.');
    // player + crosshair on nearest enemy
    put(ents, player.x - 1, player.y - 1, '/');
    put(ents, player.x, player.y - 1, '^');
    put(ents, player.x + 1, player.y - 1, '\\');
    put(ents, player.x - 1, player.y, '|');
    put(hot, player.x, player.y, '@');
    put(ents, player.x + 1, player.y, '|');
    const near = enemies.reduce((a, e) =>
      Math.hypot(e.x - player.x, e.y - player.y) < Math.hypot(a.x - player.x, a.y - player.y) ? e : a, enemies[0]);
    if (near) {
      put(hot, near.x - 2.5, near.y, '>');
      put(hot, near.x + 2.5, near.y, '<');
    }
  }

  function drawLayer(layer: string[][], color: string, alpha: number) {
    ctx!.fillStyle = color;
    ctx!.globalAlpha = alpha;
    for (let y = 0; y < rows; y++) {
      const line = layer[y].join('');
      if (line.trim()) ctx!.fillText(line, 0, y * ch);
    }
  }

  function draw() {
    const w = canvas.width / dpr, h = canvas.height / dpr;
    ctx!.clearRect(0, 0, w, h);
    compose();
    drawLayer(floor, mute, 0.4);
    drawLayer(walls, paper, 0.32);
    drawLayer(floorIn, mute, 0.75);
    drawLayer(wallsIn, paper, 0.7);
    drawLayer(ents, paper, 0.95);
    drawLayer(hot2, accent2, 0.9);
    drawLayer(hot, accent, 1);
    ctx!.globalAlpha = 1;
  }

  let visible = false;
  let last = performance.now();
  let acc = 0;
  const loop = (now: number) => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    if (visible) {
      acc += dt;
      if (acc >= 1 / 24) {
        step(acc);
        draw();
        acc = 0;
      }
    }
    requestAnimationFrame(loop);
  };

  const start = () => {
    resize();
    new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
    if (reducedMotion()) {
      for (let i = 0; i < 40; i++) step(0.05);
      draw();
      return;
    }
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
    requestAnimationFrame(loop);
  };

  const fontName = fontFamily.split(',')[0].trim();
  document.fonts
    .load(`500 ${FONT_PX}px ${fontName}`)
    .catch(() => undefined)
    .then(start);
}
