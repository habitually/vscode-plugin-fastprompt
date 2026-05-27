import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  root: resolve(__dirname),
  plugins: [vue()],
  base: '',
  build: {
    outDir: resolve(__dirname, '../../out/webview'),
    emptyDirBeforeWrite: true,
    rollupOptions: {
      input: resolve(__dirname, 'index.sidebar.html'),
      output: {
        entryFileNames: 'sidebar/index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name].[ext]',
        format: 'iife',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
})
