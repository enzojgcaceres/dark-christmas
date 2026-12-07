import { defineConfig } from 'vite';

// base './' = rutas relativas: el mismo build sirve para itch.io (ZIP) y para Vercel.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
});
