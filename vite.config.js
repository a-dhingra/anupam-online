import { defineConfig } from 'vite';

// Azure Static Web Apps publishes whatever lands in ./build
export default defineConfig({
  build: { outDir: 'build', target: 'es2020', chunkSizeWarningLimit: 800 },
});
