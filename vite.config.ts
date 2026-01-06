import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration. This exports a function because in the future you
// might want to inspect environment variables before returning the config.
// See https://vitejs.dev/config/ for details.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
});