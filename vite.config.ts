/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The one place the GitHub Pages path is set. It must match the repo name exactly: Pages paths are case-sensitive.
// Override without editing: BASE_PATH=/Other-Name/ npm run build
const BASE = process.env.BASE_PATH ?? '/Limber-Lemur/';

// Every cache this app makes starts with this. Other apps share the marloche.github.io origin.
const SLUG = 'limber-lemur';

// One stamp per build, shown in Settings so I can tell which version is running.
const BUILD = new Date().toISOString().slice(0, 16).replace('T', ' ');

const DARK = '#0e0b09';

export default defineConfig({
  base: BASE,
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // a new version waits for my tap, so it never reloads mid-workout
      injectRegister: false, // registered from src/ui/UpdateToast.tsx
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: 'Limber-Lemur',
        short_name: 'Limber',
        description: 'Calisthenics skills, one rung at a time, with guided practice.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: DARK,
        theme_color: DARK,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cacheId: SLUG,
        cleanupOutdatedCaches: true, // only touches this scope's old precaches
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
