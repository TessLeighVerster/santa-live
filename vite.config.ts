import { defineConfig } from 'vite'
// SITE is the public address. Change it here (or by env) if the site moves to its own domain.
export const SITE = process.env.SITE ?? 'https://tessleighverster.github.io/santa-live/'
export default defineConfig({
  base: process.env.BASE ?? new URL(SITE).pathname,
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 900 },
})
