/**
 * Colour palettes: the single source of truth for site colours.
 *
 * Every colour on the site (CSS, SVG art, the three.js object) reads these
 * tokens. Chosen palette (2026-12-13): Midnight Cartographer. To try another,
 * add it to PALETTES and set DEFAULT_PALETTE.
 *
 * Roles:
 *   ink / ink2 / ink3   dark background, raised surfaces, highest surfaces
 *   paper / paper2      light sections, main text on dark
 *   paperInk            text on paper
 *   primary (+Soft)     main accent: buttons, highlights, cursor, 3D object
 *   secondary           second accent: banner, accent text on paper, rings
 *   secondaryLite       secondary tuned to stay legible as text on dark
 *   mute / muteOnPaper  secondary text
 */
export interface Palette {
  id: string;
  name: string;
  note: string;
  ink: string;
  ink2: string;
  ink3: string;
  paper: string;
  paper2: string;
  paperInk: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  secondaryLite: string;
  mute: string;
  muteOnPaper: string;
}

export const PALETTES: Palette[] = [
  {
    id: 'midnight-cartographer',
    name: 'Midnight Cartographer',
    note: 'Old sea charts: ink navy, map parchment, compass gold, rust.',
    ink: '#101826',
    ink2: '#182235',
    ink3: '#233048',
    paper: '#efe6d1',
    paper2: '#e3d7bd',
    paperInk: '#141c2b',
    primary: '#d3a64b',
    primarySoft: '#e3bf72',
    secondary: '#b2452f',
    secondaryLite: '#e7856b',
    mute: '#9aa3b2',
    muteOnPaper: '#545c6b',
  },
];

export const DEFAULT_PALETTE = 'midnight-cartographer';

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

const vars = (p: Palette) =>
  [
    ['ink', p.ink],
    ['ink-2', p.ink2],
    ['ink-3', p.ink3],
    ['paper', p.paper],
    ['paper-2', p.paper2],
    ['paper-ink', p.paperInk],
    ['primary', p.primary],
    ['primary-soft', p.primarySoft],
    ['secondary', p.secondary],
    ['secondary-lite', p.secondaryLite],
    ['mute', p.mute],
    ['mute-on-paper', p.muteOnPaper],
  ]
    .map(([k, v]) => `--${k}:${v};--${k}-rgb:${rgb(v)};`)
    .join('');

/** CSS for every palette: the default on :root, the rest on [data-palette]. */
export function paletteCss(): string {
  const def = PALETTES.find((p) => p.id === DEFAULT_PALETTE)!;
  return [
    `:root{${vars(def)}}`,
    ...PALETTES.map((p) => `:root[data-palette="${p.id}"]{${vars(p)}}`),
  ].join('\n');
}
