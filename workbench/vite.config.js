import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@core': new URL('../src/core/', import.meta.url).pathname,
      '@shared': new URL('../src/shared/', import.meta.url).pathname,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: { fs: { allow: ['..'] } },
});
