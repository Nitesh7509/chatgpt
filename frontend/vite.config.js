import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = (env.API_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const socketTarget = (env.SOCKET_URL || apiTarget).replace(/\/+$/, '');
  const parsedTimeout = Number(env.API_TIMEOUT);
  const apiTimeout = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 15000;

  // In production (e.g., Vercel), forward VITE_API_URL / API_URL if set to a non-local backend
  const rawProdApi = (env.VITE_API_URL || (process.env.VERCEL ? env.API_URL : '') || '').replace(/\/+$/, '');
  const rawProdSocket = (
    env.VITE_SOCKET_URL ||
    (process.env.VERCEL ? env.SOCKET_URL : '') ||
    rawProdApi
  ).replace(/\/+$/, '');

  return {
    plugins: [react()],
    define: {
      __API_TIMEOUT__: JSON.stringify(apiTimeout),
      __PROD_API_URL__: JSON.stringify(mode === 'production' ? rawProdApi : ''),
      __PROD_SOCKET_URL__: JSON.stringify(mode === 'production' ? rawProdSocket : ''),
    },
    server: {
      port: 5173,
      proxy: {
        '/user': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
        '/chat': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: socketTarget,
          ws: true,
          changeOrigin: true,
        },
      },
    },
  };
});
