import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: la misma compilación funciona en GitHub Pages (subcarpeta) y en local.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { include: ['pruebas/**/*.test.js'], environment: 'node' },
})
