import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/fearlesspulse-c9/',
  plugins: [react(), tailwindcss()],
});
