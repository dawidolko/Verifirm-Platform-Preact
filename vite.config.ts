/*
 * Vite configuration for Verifirm: Preact app prerendered to static HTML by scripts/postbuild.mjs
 * and published from dist/ to GitHub Pages.
 */
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [preact()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
  },
});
