import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['offline.html', 'icons/habit-mark.svg', 'icons/habit-192.png', 'icons/habit-512.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Habit Tracker',
        short_name: 'Habit',
        description: 'Build steady habits with a calm, local-first tracker.',
        lang: 'th',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'icons/habit-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/habit-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/habit-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
});
