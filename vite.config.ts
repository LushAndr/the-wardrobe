import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { photos } from './photos-plugin.ts'

// Относительный base: сайт работает под любым именем репозитория на GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react(), photos()],
  server: { port: 5190, strictPort: true },
})
