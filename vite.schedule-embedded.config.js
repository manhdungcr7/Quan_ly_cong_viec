import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'src/CombinedScheduleApp-simple.jsx',
      name: 'CombinedScheduleBundle',
      fileName: () => 'combined-schedule-embedded.js',
      formats: ['iife']
    },
    rollupOptions: {
      // Embed all dependencies instead of externalizing them
      output: {
        globals: {}
      }
    }
  },
  define: { 
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production')
  },
  plugins: [react()]
});
