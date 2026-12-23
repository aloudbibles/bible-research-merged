import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist-m1c-temp',
    emptyOutDir: true,
    assetsDir: 'assets',
    rollupOptions: {
      input: resolve(process.cwd(), 'index-m1c.html'),
    },
  },
})
