import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// PREVIEW_HOST lets a hosted preview pass Vite's host check without
// committing a machine-specific hostname to this file.
const previewHost = process.env.PREVIEW_HOST

export default defineConfig({
  base: '/Lashaaaa/',
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
    allowedHosts: previewHost ? [previewHost] : [],
  },
})
