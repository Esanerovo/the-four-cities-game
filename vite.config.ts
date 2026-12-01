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
      injectRegister: 'script',
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'assets/menu/title-city-sunset.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'phaser', test: /[/\\]node_modules[/\\]phaser[/\\]/ }],
        },
      },
    },
  },
});
