import { existsSync, readFileSync } from 'node:fs'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Where the dev server forwards /api requests. Locally the backend runs on :8000;
// inside Docker Compose this will point at the backend service.
const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8000'
const proxy = { '/api': apiProxyTarget }

// Local HTTPS with mkcert (see CLAUDE.md): the phone opens the app by its LAN address, and
// service workers only run on HTTPS or localhost. Without the files, plain HTTP as before
const certFile = 'certs/cert.pem'
const keyFile = 'certs/key.pem'
const https =
  existsSync(certFile) && existsSync(keyFile)
    ? { cert: readFileSync(certFile), key: readFileSync(keyFile) }
    : undefined

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A new version waits for the user's OK: reloading on its own could lose a capture
      registerType: 'prompt',
      // The icons and favicon.ico come from `npm run pwa:icons`
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Digital Budget',
        short_name: 'Budget',
        description: 'Finanzas personales: tarjetas, MSI y modo ahorro.',
        lang: 'es-MX',
        start_url: '/',
        display: 'standalone',
        // The header's white and the page's slate-50
        theme_color: '#ffffff',
        background_color: '#f8fafc',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Only the app's files. API answers are never cached: an old balance would be worse
        // than the "Sin conexión" error each section already shows
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        // Opening /api/... (like /api/v1/docs) must reach the backend, not the app's HTML
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  server: {
    https,
    // Inside Docker on Windows, file change events don't reach the container; poll instead.
    watch:
      process.env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
    proxy,
  },
  build: {
    // Docker builds outside the mounted folder (see docker-compose.yml)
    outDir: process.env.BUILD_OUT_DIR ?? 'dist',
    // Vite only empties an outDir outside the project when told to
    emptyOutDir: true,
  },
  // `npm run pwa:preview`: the built app, where the service worker runs
  preview: { https, proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
