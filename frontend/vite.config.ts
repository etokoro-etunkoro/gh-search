import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      //ホスト上のlocalhostを見てもらう
      '/api': 'http://host.docker.internal:8000'
    }
  }
})


