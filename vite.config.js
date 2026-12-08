import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the build also works in a sub-folder, such as GitHub Pages.
export default defineConfig({ base: './', plugins: [react()] })
