import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  build: {
    chunkSizeWarningLimit: 850,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[/\\](three|three-stdlib)[/\\]/.test(id)) return 'three';
          if (/node_modules[/\\](react|react-dom|scheduler|react-is)[/\\]/.test(id)) return 'react';
          if (/node_modules[/\\](recharts|d3-[^/\\]+|victory-vendor)[/\\]/.test(id)) return 'chart';
        },
      },
    },
  },
});
