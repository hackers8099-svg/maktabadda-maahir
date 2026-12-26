import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the same build works on the website and inside the Capacitor app
export default defineConfig({
  base: './',
  plugins: [react()],
  // Only the website itself: the old design pages would stop the first start with an error.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    port: 5190,
    host: '127.0.0.1',
    // Uploaded books are locked while they are written; watching them stops Vite (EBUSY).
    watch: { ignored: ['**/server/**'] },
    // the PHP server started by "npm run api"
    proxy: { '/api': process.env.API_TARGET || 'http://127.0.0.1:8090' },
  },
});
