/*
 * Vitest configuration for Verifirm unit tests (identifiers, verdict logic, Hono Worker, i18n).
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    environment: 'node',
  },
});
