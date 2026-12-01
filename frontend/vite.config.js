import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // В режиме разработки service worker выключен, иначе браузер показывает старую версию.
      devOptions: { enabled: false },
      manifest: {
        name: 'Эконом Клиника',
        short_name: 'Эконом Клиника',
        description: 'Запись к врачу, медкарта и кабинеты сотрудников клиники',
        lang: 'ru',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#0B5D45',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Кэшируем только оболочку приложения. Ответы API (медицинские данные) не кэшируются.
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});
