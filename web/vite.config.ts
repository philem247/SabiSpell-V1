import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,woff2,mp3}'] },
      manifest: {
        name: 'SabiSpell',
        short_name: 'SabiSpell',
        description: 'Adaptive spelling game for everyone',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0A6EBD',
        background_color: '#0A6EBD',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom', pool: 'vmThreads', setupFiles: ['./src/test-setup.ts'], css: { include: [/index\.css/] } },
});
