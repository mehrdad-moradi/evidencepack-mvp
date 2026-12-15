import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  // Relative base so the build works on GitHub Pages project sites
  // (https://<user>.github.io/evidencepack-mvp/) and locally.
  base: './',
  plugins: [react()],
  build: {
    // pdfjs-dist uses top-level await; es2022 is supported by all
    // evergreen browsers since ~2023.
    target: 'es2022',
  },
});
