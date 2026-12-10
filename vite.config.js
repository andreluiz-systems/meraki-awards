import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' deixa o projeto funcionar em qualquer endereço de hospedagem (inclusive dentro de uma subpasta).
// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
})
