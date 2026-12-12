import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'geometry';
          if (id.includes('/node_modules/three/')) return 'webgl';
        },
      },
    },
  },
});
