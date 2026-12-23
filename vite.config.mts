import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function setupRouting(backend: string): Plugin {
  return {
    name: 'gml-setup',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (!path || (path !== '/' && !/^\/mnt(\/|$)/.test(path))) return next();
        let needsSetup = false;
        try {
          const response = await fetch(new URL('/api/v1/settings/checkInstalled', backend), {
            redirect: 'manual',
            signal: AbortSignal.timeout(3000),
          });
          needsSetup = response.ok;
        } catch {
          // Match Angie when the backend is still starting.
        }
        if ((path === '/') === needsSetup) {
          res.writeHead(307, { Location: needsSetup ? '/mnt' : '/' });
          res.end();
        } else next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'DEV_');
  const backend = env.DEV_BACKEND_URL || 'http://127.0.0.1:5002';
  const skins = env.DEV_SKINS_URL || 'http://127.0.0.1:5086';
  return {
    plugins: [react(), setupRouting(backend)],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: true,
      proxy: {
        '/api': backend,
        '/swagger': backend,
        '^/health(?:[?]|$)': backend,
        '/ws': { target: backend, ws: true },
        '^/skins(?:/|[?]|$)': {
          target: skins,
          rewrite: (path) => path.replace(/^\/skins\/?/, '/'),
        },
      },
    },
  };
});
