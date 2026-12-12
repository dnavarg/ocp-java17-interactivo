import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/ocp-java17-interactivo/',
  plugins: [react()],
});
