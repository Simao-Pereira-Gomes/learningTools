import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths, so the build works on any static host.
  base: './',
  plugins: [svelte()],
  test: { include: ['src/**/*.test.ts'] },
})
