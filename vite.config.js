import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base = de naam van de GitHub-repository, zodat de app werkt op
// https://<gebruiker>.github.io/Praesidium-React/
export default defineConfig({
  base: '/Praesidium-React/',
  plugins: [react(), tailwindcss()],
})
