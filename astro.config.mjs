// @ts-check
import { defineConfig } from 'astro/config';

// Static output. Client JS is progressive enhancement (see CLAUDE.md).
// `site` is set in Phase 8 once the domain is decided.
export default defineConfig({
  output: 'static',
  vite: {
    // three.js is lazy-loaded for the hero 3D object; its chunk is expected to be large.
    build: { chunkSizeWarningLimit: 700 },
  },
});
