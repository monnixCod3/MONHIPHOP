import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from the repository root on the custom domain (monhiphop.de5.net), so base is "/".
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 },
});
