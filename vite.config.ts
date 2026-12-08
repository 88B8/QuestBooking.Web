import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { QUESTBOOKING_API_TARGET = 'http://127.0.0.1:5166' } = loadEnv(mode, process.cwd(), 'QUESTBOOKING_')
  const proxy = { '/api': { target: QUESTBOOKING_API_TARGET, changeOrigin: true } }
  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5186, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
  }
})
