import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = (env.API_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const socketTarget = (env.SOCKET_URL || apiTarget).replace(/\/+$/, '');
  const parsedTimeout = Number(env.API_TIMEOUT);
  const apiTimeout = Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 15000;

  return {
    plugins: [react()],
    define: {
      __API_TIMEOUT__: JSON.stringify(apiTimeout),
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
