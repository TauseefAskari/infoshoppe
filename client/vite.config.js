import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Express API (built later) is expected on :5000 in development.
// Requests to /api/* are proxied there so the browser never needs CORS in dev.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
