import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'src/combined-calendar.jsx',
      name: 'CombinedCalendarBundle',
      fileName: () => 'combined-calendar.js',
      formats: ['iife']
    },
    rollupOptions: {
  external: ['react','react-dom','react/jsx-runtime'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM'
        }
      }
    }
  },
  define: { 'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV) },
  plugins: [react()]
});
