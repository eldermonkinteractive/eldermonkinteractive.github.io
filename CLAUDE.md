# Eldermonk Interactive: studio website

Studio site for Eldermonk Interactive (founder: Sarbo). Goal: showcase our games (One Bit Kill, CrumbleChess) to attract **investors/publishers** and **clients** (Android & PC game development).

The plan is in `PLAN.md` (v2). The old portfolio/ASCII plan is superseded.

## Workflow rules

- Current state: **v2 built end-to-end, waiting for Sarbo's review and feedback.**
- Do not invent project facts, metrics, prices, funding amounts or testimonials. Marketing tone copy is fine; facts are Sarbo's.

## Stack

- Astro (static output), TypeScript strict, content collections with zod (`src/content.config.ts`).
- Plain CSS with design tokens (`src/styles/tokens.css`). No CSS/UI framework.
- Client JS lives in `src/scripts/` and is progressive enhancement: the page must read fine without it.
- three.js for the hero 3D object, lazy-loaded (`src/scripts/scene.ts`).

## Data rules

- All content lives in `src/data/*.json`, read through content collections.
- Unconfirmed values are the literal string `"TODO"`. Never replace a TODO with a guess.
- Components skip TODO values and hide TODO links (`src/lib/todo.ts`), so the site looks finished while data is incomplete.
- `npm run validate` checks schemas, `npm run todos` lists open placeholders.

## Design rules

- Palette and type in `PLAN.md` / `tokens.css`. Professional, business-casual, creative. No ASCII styling.
- Animate `transform` and `opacity` only. Respect `prefers-reduced-motion` (CSS and JS).
- Custom cursor only on fine pointers; native cursor elsewhere.
- No horizontal scroll at 360 px. Visible focus ring. Semantic HTML.

## Commands

- `npm run dev` dev server
- `npm run build` production build into `dist/`
- `npm run validate` validate data
- `npm run todos` list open placeholders
