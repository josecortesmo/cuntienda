import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const devPort = Number(process.env.VITE_PORT ?? 5180);
const apiTarget = process.env.VITE_API_URL ?? 'http://localhost:3100';
const usePolling = process.env.CHOKIDAR_USEPOLLING === 'true';
const watchIgnored = [
  '**/node_modules/**',
  '**/dist/**',
  '**/coverage/**',
  '**/playwright-report/**',
  '**/test-results/**',
  '**/.git/**',
];

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: devPort,
    strictPort: true,
    watch: {
      ignored: watchIgnored,
      ...(usePolling ? { usePolling: true, interval: 1000 } : {}),
    },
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