const { defineConfig } = require('vite');
const react = require('@vitejs/plugin-react');
const path = require('path');

/** @type {import('vite').UserConfig} */
module.exports = defineConfig({
  // GitHub Pages project-site path
// Static preview deployment; API backend integration will be handled separately.
// Pages enablement is managed by the deployment workflow.
  base: '/dasexpertprojournal/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      '/screenshots': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, '../web/dist'),
    emptyOutDir: true,
    sourcemap: true,
  },
});
