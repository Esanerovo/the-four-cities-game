import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Root domains use /. Repository-hosted pages can set GAME_BASE_PATH=/repo/.
const base = process.env.GAME_BASE_PATH ?? '/';
if (!base.startsWith('/') || !base.endsWith('/'))
  throw new Error('GAME_BASE_PATH must begin and end with /.');

export default defineConfig({
  base,
  plugins: [
    VitePWA({
      // Keep the existing relative manifest so root and repository-path builds agree.
      manifest: false,
      injectRegister: 'script-defer',
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'manifest.webmanifest', 'assets/menu/title-city-sunset.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html}'],
        globIgnores: ['**/pwa-update-reload.js'],
        importScripts: ['pwa-update-reload.js'],
        navigateFallback: base + 'index.html',
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // Keep large art out of the install download. Cache it as the game uses it.
            urlPattern: /\/assets\/[^?#]+\.(?:png|json)(?:\?|$)/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'harborline-game-art',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 180, purgeOnQuotaError: true },
            },
          },
        ],
      },
    }),
  ],
  build: {
    // Both chunks (Phaser ~1196 KB, app ~592 KB) legitimately exceed Vite's 500 KB
    // default because Phaser itself is large. The split is already in place via
    // codeSplitting below; raising the limit suppresses the false-positive advisory
    // while still surfacing genuinely unexpected growth above 1400 KB.
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'phaser', test: /[/\\]node_modules[/\\]phaser[/\\]/ }],
        },
      },
    },
  },
});
