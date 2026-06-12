import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  appType: 'spa',

  // IMPORTANT: PWA served from /app
  base: '/app/',

  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: 'auto',
      manifestFilename: 'manifest.webmanifest',

      devOptions: {
        enabled: true,
      },

      includeAssets: ['favicon.ico', 'icons/*.png', 'offline.html'],

      manifest: {
        name: 'Employee ESS Portal',
        short_name: 'ESS',
        description: 'Employee Self-Service Portal for HRMS',

        theme_color: '#1e40af',
        background_color: '#ffffff',

        display: 'standalone',
        orientation: 'portrait',

        // IMPORTANT
        start_url: '/app/login',
        scope: '/app/',

        icons: [
          {
            src: '/app/icons/icon-192.png',
            sizes: '266x266',
            type: 'image/png'
          },
          {
            src: '/app/icons/icon-512.png',
            sizes: '266x266',
            type: 'image/png'
          },
          {
            src: '/app/icons/icon-512.png',
            sizes: '266x266',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },

      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],

        navigateFallback: '/app/index.html',

        navigateFallbackDenylist: [/^\/api/],

        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24
              },
              networkTimeoutSeconds: 10
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          }
        ]
      }
    })
  ],

  server: {
    host: '0.0.0.0',
    port: 3001,
    strictPort: true,

    proxy: {
      '/api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});