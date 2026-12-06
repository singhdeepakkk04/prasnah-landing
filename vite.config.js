import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        // When the API server is not running, answer with a clear JSON error instead of a blank 500
        configure: (proxy) => {
          proxy.on('error', (err, _req, res) => {
            console.error('\n[vite] /api proxy failed: the API server is not running on port 4000. Start both with:  npm run dev\n')
            if (res && !res.headersSent && typeof res.writeHead === 'function') {
              res.writeHead(502, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ ok: false, error: 'The enquiry service is not running right now. Please email info@thesmalldatastore.com directly.' }))
            }
          })
        },
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        v2: resolve(__dirname, 'v2.html'),
      },
    },
  },
})
