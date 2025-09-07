import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'src/CombinedScheduleApp.jsx',
      name: 'CombinedScheduleBundle',
      fileName: () => 'combined-schedule.js',
      formats: ['iife']
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'axios'],
      output: {
        globals: {
          'react': 'React',
          'react-dom': 'ReactDOM',
          'axios': 'axios'
        }
      }
    }
  },
  define: { 
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production')
  },
  plugins: [react()]
});
