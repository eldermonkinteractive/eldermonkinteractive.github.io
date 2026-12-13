import {
  ACESFilmicToneMapping,
  Box3,
  Vector3,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { finePointer, lerp, reducedMotion } from './motion';

/**
 * Hero 3D scene: a dev desk setup (laptop + second monitor) with a mouse and a
 * game controller orbiting it. Built from primitives as a stand-in; to use a
 * real model, replace buildDeskSetup() with a GLTFLoader load.
 * Colours come from the palette tokens (src/lib/palettes.ts).
 */

type Tokens = Record<
  'ink' | 'ink2' | 'ink3' | 'paper' | 'primary' | 'secondary' | 'secondaryLite' | 'mute',
  string
>;

function readTokens(): Tokens {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb;
  return {
    ink: v('--ink', '#101826'),
    ink2: v('--ink-2', '#182235'),
    ink3: v('--ink-3', '#233048'),
    paper: v('--paper', '#efe6d1'),
    primary: v('--primary', '#d3a64b'),
    secondary: v('--secondary', '#b2452f'),
    secondaryLite: v('--secondary-lite', '#e7856b'),
    mute: v('--mute', '#9aa3b2'),
  };
}

/* ---------- Screen textures ---------- */

function makeScreen(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return { ctx, tex };
}

/** Code editor: scrolling syntax-coloured lines and a blinking caret. */
function drawCode(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, k: Tokens) {
  ctx.fillStyle = k.ink;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = k.ink2;
  ctx.fillRect(0, 0, w, 26);
  [k.secondaryLite, k.primary, k.mute].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(16 + i * 16, 13, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = k.ink2;
  ctx.fillRect(0, 26, 34, h);

  const lineH = 17;
  const scroll = (t * 14) % lineH;
  const first = Math.floor((t * 14) / lineH);
  const colours = [k.primary, k.secondaryLite, k.paper, k.mute, k.paper];
  for (let i = 0; i < 20; i++) {
    const n = first + i;
    const y = 40 + i * lineH - scroll;
    if (y < 30 || y > h - 6) continue;
    const r = (s: number) => {
      const x = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = k.mute;
    ctx.fillRect(10, y - 5, 14, 4);
    ctx.globalAlpha = 0.85;
    let x = 44 + Math.floor(r(1) * 4) * 18;
    const parts = 1 + Math.floor(r(2) * 4);
    for (let j = 0; j < parts; j++) {
      const len = 22 + r(3 + j) * 90;
      ctx.fillStyle = colours[Math.floor(r(9 + j) * colours.length)];
      ctx.fillRect(x, y - 6, len, 6);
      x += len + 9;
    }
    ctx.globalAlpha = 1;
  }
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = k.primary;
    ctx.fillRect(44 + ((t * 40) % 160), h - 40, 9, 14);
  }
}

/** Game view: a tiny 1-bit top-down shooter loop. */
function drawGame(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, k: Tokens) {
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = k.paper;
  ctx.globalAlpha = 0.09;
  for (let y = 0; y < h; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < w; x += 6) ctx.fillRect(x, y, 2, 2);
  ctx.globalAlpha = 1;
  ctx.fillRect(14, 14, w - 28, 4);
  ctx.fillRect(14, h - 18, w - 28, 4);
  ctx.fillRect(14, 14, 4, h - 28);
  ctx.fillRect(w - 18, 14, 4, h - 28);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(w * 0.3, h * 0.3, 40, 40);
  ctx.fillRect(w * 0.65, h * 0.55, 30, 60);
  ctx.globalAlpha = 1;

  const px = w * 0.42 + Math.sin(t * 0.9) * 60;
  const py = h * 0.62 + Math.cos(t * 1.3) * 30;
  ctx.fillRect(px - 10, py - 10, 20, 20);

  const enemies = [0, 1, 2].map((i) => ({
    x: w * (0.7 + 0.08 * i) + Math.sin(t * 1.7 + i * 2) * 25,
    y: h * (0.25 + 0.15 * i) + Math.cos(t * 1.1 + i) * 18,
  }));
  for (const e of enemies) {
    ctx.fillStyle = k.paper;
    ctx.fillRect(e.x - 9, e.y - 9, 18, 18);
    ctx.fillStyle = '#07090f';
    ctx.fillRect(e.x - 5, e.y - 4, 3, 3);
    ctx.fillRect(e.x + 2, e.y - 4, 3, 3);
  }
  const tgt = enemies[Math.abs(Math.floor(t / 1.5)) % 3];
  ctx.fillStyle = k.primary;
  for (let i = 0; i < 4; i++) {
    const p = (t * 2.2 + i / 4) % 1;
    ctx.fillRect(px + (tgt.x - px) * p - 3, py + (tgt.y - py) * p - 3, 6, 6);
  }
  ctx.strokeStyle = k.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tgt.x, tgt.y, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = k.paper;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('FLOOR 07', 28, 40);
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = i < 3 ? 1 : 0.25;
    ctx.fillRect(28 + i * 14, 48, 10, 6);
  }
  ctx.globalAlpha = 1;
}

/* ---------- Models ---------- */

function buildDeskSetup() {
  const root = new Group();
  const desk = new Group();
  desk.position.x = 0.45;
  root.add(desk);

  const bodyMat = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.7 });
  const darkMat = new MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 });
  const accentMat = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.5, emissiveIntensity: 0.4 });
  const accent2Mat = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.3, emissiveIntensity: 0.35 });

  // Laptop
  const codeScreen = makeScreen(512, 320);
  const laptop = new Group();
  laptop.add(new Mesh(new RoundedBoxGeometry(2.3, 0.09, 1.55, 3, 0.04), bodyMat));
  const kb = new Mesh(new BoxGeometry(2.0, 0.01, 0.78), darkMat);
  kb.position.set(0, 0.05, -0.18);
  const pad = new Mesh(new BoxGeometry(0.75, 0.01, 0.42), darkMat);
  pad.position.set(0, 0.05, 0.47);
  laptop.add(kb, pad);
  const hinge = new Group();
  hinge.position.set(0, 0.045, -0.77);
  hinge.rotation.x = -0.28;
  const lid = new Mesh(new RoundedBoxGeometry(2.3, 1.5, 0.06, 3, 0.03), bodyMat);
  lid.position.set(0, 0.75, 0);
  const codeFace = new Mesh(
    new PlaneGeometry(2.12, 1.32),
    new MeshBasicMaterial({ map: codeScreen.tex, toneMapped: false }),
  );
  codeFace.position.set(0, 0.75, 0.032);
  hinge.add(lid, codeFace);
  laptop.add(hinge);
  laptop.position.set(-1.3, -0.85, 0.75);
  laptop.rotation.y = 0.35;
  desk.add(laptop);

  // Second monitor
  const gameScreen = makeScreen(640, 360);
  const monitor = new Group();
  monitor.add(new Mesh(new RoundedBoxGeometry(3.0, 1.75, 0.09, 3, 0.04), bodyMat));
  const gameFace = new Mesh(
    new PlaneGeometry(2.86, 1.6),
    new MeshBasicMaterial({ map: gameScreen.tex, toneMapped: false }),
  );
  gameFace.position.z = 0.047;
  const neck = new Mesh(new BoxGeometry(0.16, 0.9, 0.08), bodyMat);
  neck.position.set(0, -1.15, -0.1);
  const foot = new Mesh(new RoundedBoxGeometry(1.0, 0.06, 0.6, 3, 0.03), bodyMat);
  foot.position.set(0, -1.6, -0.05);
  const strip = new Mesh(new BoxGeometry(2.9, 0.02, 0.02), accentMat);
  strip.position.set(0, -0.86, 0.05);
  monitor.add(gameFace, neck, foot, strip);
  monitor.position.set(1.05, 0.6, -0.6);
  monitor.rotation.y = -0.28;
  desk.add(monitor);
  desk.rotation.x = 0.1;

  // Mouse
  const mouse = new Group();
  const shell = new Mesh(new SphereGeometry(0.32, 32, 24), bodyMat);
  shell.scale.set(0.72, 0.42, 1.05);
  const wheel = new Mesh(new CylinderGeometry(0.05, 0.05, 0.05, 20), accentMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.13, -0.15);
  const seam = new Mesh(new BoxGeometry(0.008, 0.02, 0.28), darkMat);
  seam.position.set(0, 0.135, -0.2);
  mouse.add(shell, wheel, seam);
  mouse.scale.setScalar(1.25);

  // Controller
  const controller = new Group();
  controller.add(new Mesh(new RoundedBoxGeometry(1.05, 0.22, 0.55, 4, 0.1), bodyMat));
  for (const s of [-1, 1]) {
    const grip = new Mesh(new CapsuleGeometry(0.17, 0.32, 6, 16), bodyMat);
    grip.rotation.x = Math.PI / 2;
    grip.rotation.z = s * 0.45;
    grip.position.set(s * 0.42, -0.02, 0.3);
    const stick = new Mesh(new CylinderGeometry(0.075, 0.09, 0.09, 20), darkMat);
    stick.position.set(s * 0.2, 0.14, s === -1 ? -0.05 : 0.12);
    controller.add(grip, stick);
  }
  const btnGeo = new SphereGeometry(0.045, 16, 12);
  const buttons: Array<[number, number, MeshStandardMaterial]> = [
    [0.38, -0.1, accentMat],
    [0.46, -0.02, accent2Mat],
    [0.3, -0.02, accent2Mat],
    [0.38, 0.06, accentMat],
  ];
  for (const [x, z, m] of buttons) {
    const b = new Mesh(btnGeo, m);
    b.position.set(x, 0.12, z);
    controller.add(b);
  }
  const dpad = new Mesh(new BoxGeometry(0.16, 0.03, 0.05), darkMat);
  dpad.position.set(-0.38, 0.12, -0.04);
  const dpad2 = dpad.clone();
  dpad2.rotation.y = Math.PI / 2;
  controller.add(dpad, dpad2);
  controller.scale.setScalar(0.95);

  root.add(mouse, controller);

  // Orbit path (torus lies in XY; tilted about X)
  const R = 3.5;
  const tilt = Math.PI / 2 - 0.3;
  const ringMat = new MeshBasicMaterial({ transparent: true, opacity: 0.35 });
  const ring = new Mesh(new TorusGeometry(R, 0.006, 6, 220), ringMat);
  ring.rotation.x = tilt;
  root.add(ring);
  const orbit = (obj: Group, a: number) => {
    const y = Math.sin(a) * R;
    obj.position.set(Math.cos(a) * R, y * Math.cos(tilt), y * Math.sin(tilt));
  };

  // Dust
  const count = 360;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 3.8 + Math.random() * 4.5;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = r * Math.cos(ph);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(pos, 3));
  const dustMat = new PointsMaterial({ size: 0.025, transparent: true, opacity: 0.6 });
  const dust = new Points(dustGeo, dustMat);
  root.add(dust);

  let tokens = readTokens();
  const paint = (k: Tokens) => {
    tokens = k;
    bodyMat.color.set(k.ink3).lerp(new Color(k.mute), 0.4);
    darkMat.color.set(k.ink);
    accentMat.color.set(k.primary);
    accentMat.emissive.set(k.primary);
    accent2Mat.color.set(k.secondaryLite);
    accent2Mat.emissive.set(k.secondaryLite);
    ringMat.color.set(k.primary);
    dustMat.color.set(k.secondaryLite);
  };

  let lastScreen = -1;
  const spin = (t: number) => {
    desk.rotation.y = Math.sin(t * 0.35) * 0.12;
    desk.position.y = Math.sin(t * 0.8) * 0.06;

    const a = t * 0.45;
    orbit(mouse, a);
    orbit(controller, a + Math.PI);
    mouse.rotation.set(0.4 + Math.sin(t * 0.7) * 0.3, t * 0.9, 0.2);
    controller.rotation.set(0.6 + Math.sin(t) * 0.3, t * 0.7, Math.sin(t * 0.8) * 0.4);
    dust.rotation.y = t * 0.02;

    const f = Math.floor(t * 20); // screens redraw at ~20 fps
    if (f !== lastScreen) {
      lastScreen = f;
      drawCode(codeScreen.ctx, 512, 320, t, tokens);
      drawGame(gameScreen.ctx, 640, 360, t, tokens);
      codeScreen.tex.needsUpdate = true;
      gameScreen.tex.needsUpdate = true;
    }
  };

  return { root, spin, paint, mouse, controller, bodyMat };
}

/**
 * Swap the built-in orbiting props for downloaded low-poly models when present:
 * public/models/mouse.glb and public/models/controller.glb. Each is centred,
 * scaled to `size` and tinted halfway toward the palette's body colour.
 */
async function loadProp(slot: Group, url: string, size: number, body: MeshStandardMaterial) {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) return;
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    const box = new Box3().setFromObject(model);
    const dims = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    model.position.sub(centre);
    const wrap = new Group();
    wrap.add(model);
    wrap.scale.setScalar(size / Math.max(dims.x, dims.y, dims.z));
    // Lift dark parts toward a light slate so they read on the dark hero;
    // keep coloured details (buttons etc.) but pull them toward the palette.
    const light = body.color.clone().lerp(new Color(0xffffff), 0.25);
    model.traverse((o) => {
      const mesh = o as Mesh;
      const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as MeshStandardMaterial[];
      for (const m of mats) {
        if (!m || !('color' in m)) continue;
        if (m.map) {
          // textured parts (e.g. a black body texture): recolour flat from the palette
          m.map = null;
          m.color.copy(light);
        }
        const hsl = { h: 0, s: 0, l: 0 };
        m.color.getHSL(hsl);
        if (hsl.l < 0.35 || hsl.s < 0.15) m.color.lerp(light, 0.75);
        else m.color.lerp(body.color, 0.25);
        if ('metalness' in m) {
          m.metalness = 0.35;
          m.roughness = 0.45;
        }
        m.needsUpdate = true;
      }
    });
    slot.clear();
    slot.scale.setScalar(1);
    slot.add(wrap);
  } catch {
    /* keep the built-in stand-in */
  }
}

export function initScene(canvas: HTMLCanvasElement): void {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return; // No WebGL: the CSS fallback stays visible.
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.6, 10.5);
  camera.lookAt(0, 0, 0);

  const ambient = new AmbientLight(0xffffff, 0.9);
  const key = new PointLight(0xffffff, 55, 30);
  key.position.set(4, 4, 5);
  const rim = new PointLight(0xffffff, 45, 30);
  rim.position.set(-5, -1, 2);
  const screenGlow = new PointLight(0xffffff, 14, 8);
  screenGlow.position.set(1, 0.6, 1.6);
  const fill = new DirectionalLight(0xffffff, 0.9);
  fill.position.set(0, 5, 6);
  scene.add(ambient, key, rim, screenGlow, fill);

  const { root, spin, paint, mouse, controller, bodyMat } = buildDeskSetup();
  scene.add(root);

  const applyPalette = () => {
    const k = readTokens();
    paint(k);
    ambient.color.set(k.mute);
    key.color.set(k.primary);
    rim.color.set(k.secondaryLite);
    screenGlow.color.set(k.paper);
    fill.color.set(k.paper);
  };
  applyPalette();
  loadProp(mouse, '/models/mouse.glb', 0.95, bodyMat);
  loadProp(controller, '/models/controller.glb', 1.7, bodyMat);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 1 ? 14 : 10.5;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let px = 0, py = 0, cx = 0, cy = 0;
  if (finePointer()) {
    window.addEventListener('pointermove', (e) => {
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }

  const still = reducedMotion();
  let running = true;
  new IntersectionObserver(([en]) => { running = en.isIntersecting; }).observe(canvas);

  let t = 0;
  let prev = performance.now();
  const frame = (now = performance.now()) => {
    const dt = Math.max(0, Math.min((now - prev) / 1000, 0.05));
    prev = now;
    if (running) {
      t += dt;
      cx = lerp(cx, px, 0.05);
      cy = lerp(cy, py, 0.05);
      spin(t);
      root.rotation.y = -0.2 + cx * 0.5;
      root.rotation.x = 0.08 + cy * 0.25;
      renderer.render(scene, camera);
    }
    if (!still) requestAnimationFrame(frame);
  };

  if (still) {
    spin(2);
    root.rotation.set(0.08, -0.2, 0);
    renderer.render(scene, camera);
  } else {
    frame();
  }
  document.documentElement.classList.add('scene-ready');
}
