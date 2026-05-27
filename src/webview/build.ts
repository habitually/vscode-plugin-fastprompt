import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function main() {
  const rootDir = resolve(__dirname)
  const outDir = resolve(__dirname, '../../out/webview')

  console.log('Building sidebar...')

  // 构建 sidebar
  await build({
    root: rootDir,
    plugins: [vue()],
    base: '',
    build: {
      outDir,
      emptyDirBeforeWrite: true,
      rollupOptions: {
        input: resolve(rootDir, 'index.sidebar.html'),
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
        '@': resolve(rootDir, 'src'),
      },
    },
  })

  console.log('Building visualization...')

  // 构建 visualization
  await build({
    root: rootDir,
    plugins: [vue()],
    base: '',
    build: {
      outDir,
      emptyDirBeforeWrite: false,
      rollupOptions: {
        input: resolve(rootDir, 'index.visualization.html'),
        output: {
          entryFileNames: 'visualization/index.js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name].[ext]',
          format: 'iife',
        },
      },
    },
    resolve: {
      alias: {
        '@': resolve(rootDir, 'src'),
      },
    },
  })

  console.log('Build complete!')
}

main().catch(console.error)
