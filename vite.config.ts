/*
 * Vite configuration for Verifirm: Preact SPA with Vanilla Extract CSS,
 * emitting a static bundle into dist/ for GitHub Pages.
 */
import preact from '@preact/preset-vite';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [preact(), vanillaExtractPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
