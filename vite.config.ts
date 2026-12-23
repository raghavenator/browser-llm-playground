import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base: works on GitHub Pages whatever the repo is called.
export default defineConfig({ base: './', plugins: [react()], worker: { format: 'es' } })
