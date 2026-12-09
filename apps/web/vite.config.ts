import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const devPort = Number(process.env.VITE_PORT ?? 5180);
const apiTarget = process.env.VITE_API_URL ?? 'http://localhost:3100';
const usePolling = process.env.CHOKIDAR_USEPOLLING === 'true';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: devPort,
    strictPort: true,
    watch: usePolling ? { usePolling: true, interval: 1000 } : undefined,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});