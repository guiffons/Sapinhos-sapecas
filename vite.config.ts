import { defineConfig } from 'vite';

// base relativa: o mesmo build roda na web, no itch.io e dentro do .exe (file://)
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 200_000, chunkSizeWarningLimit: 1500 },
  server: { port: 3000 },
});
