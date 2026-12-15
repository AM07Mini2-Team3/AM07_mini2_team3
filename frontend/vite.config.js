import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000, // Backend CORS 허용 Origin(http://localhost:3000)과 맞춤
    strictPort: true,
  },
})
