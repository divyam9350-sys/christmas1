import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const introVideoPath = path.resolve(rootDir, 'public/intro/priiiii_christmas_intro_720p.mp4');
const hasIntroVideo = fs.existsSync(introVideoPath);

export default defineConfig({
  plugins: [react()],
  define: {
    __HAS_INTRO_VIDEO__: JSON.stringify(hasIntroVideo),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'vendor-three';
          if (id.includes('@react-three/')) return 'vendor-r3f';
          if (id.includes('postprocessing')) return 'vendor-postfx';
        },
      },
    },
  },
});
