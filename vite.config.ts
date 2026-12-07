import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths so the build works from any folder (GitHub Pages, a phone, a zip).
  base: './',
  test: {
    environment: 'node',
  },
});
