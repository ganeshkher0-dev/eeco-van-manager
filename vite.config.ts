import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Neutral slate theme; the header and splash use navy.
const THEME_COLOR = '#131c2e'; // matches the app header
const BACKGROUND_COLOR = '#f4f6f8';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        id: '/',
        name: 'Eeco Van Manager',
        short_name: 'Eeco Manager',
        description:
          'Offline-first business manager for a school transport and office pickup/drop van service.',
        lang: 'en-IN',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/#/dashboard',
        scope: '/',
        background_color: BACKGROUND_COLOR,
        theme_color: THEME_COLOR,
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache the built shell; the app makes no network calls at
        // runtime, so no runtime caching strategies are configured.
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/sw\.js$/, /manifest\.webmanifest$/, /workbox-/],
      },
    }),
  ],
});
