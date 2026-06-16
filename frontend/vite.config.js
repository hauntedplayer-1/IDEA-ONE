import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // This is the second crucial fix!
  base: './', // Force relative paths for CSS and JS
  server: {
    allowedHosts: ['.loca.lt'],
  }
})