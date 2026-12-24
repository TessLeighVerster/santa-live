import { defineConfig } from 'vite'
import { SITE } from './src/site'
export default defineConfig({
  base: process.env.BASE ?? new URL(SITE).pathname,
  server: { port: 5199, strictPort: true, hmr: false, watch: { ignored: ['**/.cache/**', '**/shots/**', '**/data/**'] } },
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 900 },
})
