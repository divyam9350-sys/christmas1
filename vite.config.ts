import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function resolveIntroVideoUrl(): string | null {
  const canonical = path.resolve(rootDir, 'public/intro/winter_kingdom_intro.mp4');
  if (fs.existsSync(canonical)) {
    return '/intro/winter_kingdom_intro.mp4';
  }
  const startingDir = path.resolve(rootDir, 'public/starting video');
  if (fs.existsSync(startingDir)) {
    const mp4 = fs
      .readdirSync(startingDir)
      .filter((f) => f.toLowerCase().endsWith('.mp4'))
      .sort()[0];
    if (mp4) {
      return `/starting%20video/${encodeURIComponent(mp4)}`;
    }
  }
  const fallback = path.resolve(rootDir, 'public/intro/priiiii_christmas_intro_720p.mp4');
  if (fs.existsSync(fallback)) {
    return '/intro/priiiii_christmas_intro_720p.mp4';
  }
  return null;
}

const introVideoUrl = resolveIntroVideoUrl();
const firstFramePath = path.resolve(rootDir, 'public/assets/starting_first_frame.jpg');
const firstFrameUrl = fs.existsSync(firstFramePath) ? '/assets/starting_first_frame.jpg' : null;
const finalFramePath = path.resolve(rootDir, 'public/assets/starting_final_frame.jpg');
const finalFrameUrl = fs.existsSync(finalFramePath) ? '/assets/starting_final_frame.jpg' : null;

export default defineConfig({
  plugins: [react()],
  define: {
    __HAS_INTRO_VIDEO__: JSON.stringify(Boolean(introVideoUrl)),
    __INTRO_VIDEO_URL__: JSON.stringify(introVideoUrl ?? ''),
    __FIRST_FRAME_URL__: JSON.stringify(firstFrameUrl ?? ''),
    __FINAL_FRAME_URL__: JSON.stringify(finalFrameUrl ?? ''),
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
