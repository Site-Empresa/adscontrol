import { defineConfig } from 'vite';

export default defineConfig({
  base: '/vfas-embed/',
  build: {
    outDir: '../public/vfas-embed',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 1500
  }
});
