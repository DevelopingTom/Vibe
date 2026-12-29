import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build also works under a sub-path such as GitHub Pages' /Vibe/.
  base: './',
  plugins: [svelte()],
  test: { include: ['src/**/*.test.ts'] },
});
