import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    tailwindcss()
  ],
  server: {
    proxy: {
      '/login': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass(req) {
          if (req.method === 'GET') return req.url
        },
      },
      '/register': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass(req) {
          if (req.method === 'GET') return req.url
        },
      },
    },
  },
})
