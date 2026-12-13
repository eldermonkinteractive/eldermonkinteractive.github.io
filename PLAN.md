# Eldermonk Interactive: studio site plan (v2)

> v2 replaces the earlier personal-portfolio / ASCII plan. Direction from Sarbo (2026-12-13):
> professional business-casual studio site, no ASCII styling, rich motion, a 3D object,
> custom crosshair cursor. Built end-to-end in one pass, then reviewed as a whole.

## Goal

The site sells **Eldermonk Interactive** as a studio, to two audiences:

1. **Investors / publishers**: back our indie games (One Bit Kill, CrumbleChess).
2. **Clients**: hire us to build Android and PC games.

Every screen should answer: who we are, what we've made, why trust us, how to reach us.

## Look and feel

- Business-casual with a creative edge. Inspired by small studios' sites: big confident type,
  dark ink canvas, warm paper sections for rhythm, generous whitespace, motion that feels crafted.
- **Palette**: under review. Six vintage palettes live in `src/lib/palettes.ts` (single source for CSS,
  SVG art and the 3D object). Default: *Espresso & Brass* (Sarbo's palette, deepened). Others: Molasses Rum
  (Sarbo's original), Oxblood & Ivory, Bottle Green & Gilt, Midnight Cartographer, Tobacco & Patina.
  In dev, switch with the picker bottom-left, the P key, or `?palette=<id>`. Once chosen: set
  `DEFAULT_PALETTE`, and optionally delete the others and the picker.
  Token roles: ink / ink-2 / ink-3 (dark base, surfaces), paper (light), primary (gold: CTAs, highlights,
  cursor), secondary (second accent), secondary-lite (secondary as text on dark), mute.
