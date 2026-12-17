import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const adminSlash = {
  name: 'admin-slash',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/admin') req.url = '/admin/';
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), adminSlash],
  server: { allowedHosts: ['paltry-drainage-foothold.ngrok-free.dev'], proxy: { '/api': 'http://localhost:4000' } },
  build: { rollupOptions: { input: { site: 'index.html', admin: 'admin/index.html' } } },
});
