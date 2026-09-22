import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En développement (`npm run dev`), les appels /api sont relayés vers Laravel (port 8000).
// En production (`npm run build`), l'application est compilée dans backend/public/app
// et servie directement par Laravel.
const LARAVEL = 'http://127.0.0.1:8000'

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  base: command === 'build' ? '/app/' : '/',
  build: {
    outDir: '../backend/public/app',
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': LARAVEL,
      '/logo.png': LARAVEL,
    },
  },
}))
