import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // pdfjs-dist uses top-level await; es2022 is supported by all
    // evergreen browsers since ~2023.
    target: 'es2022',
  },
});
