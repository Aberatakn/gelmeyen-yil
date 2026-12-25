import { defineConfig } from 'vite';
export default defineConfig({
  server: { port: 5173, proxy: { '/socket.io': { target: 'http://localhost:3047', ws: true } } },
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
