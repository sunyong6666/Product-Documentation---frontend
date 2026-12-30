import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  // A single deferred script works on static hosts and when opened via file://.
  build: {
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
  plugins: [
    vue(),
    {
      name: 'local-file-entry',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: html => html.replace('type="module" crossorigin', 'defer')
          .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"'),
      },
    },
  ],
})
