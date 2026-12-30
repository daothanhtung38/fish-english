import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const apiTarget = mode === 'ide' ? 'http://127.0.0.1:8081' : 'http://127.0.0.1:8080'
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: mode === 'ide' ? 5174 : 5173,
      strictPort: true,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/media': { target: apiTarget, changeOrigin: true },
        '/actuator': { target: apiTarget, changeOrigin: true },
      },
    },
    test: {
      include: ['src/**/*.test.{ts,tsx}'],
      environment: 'jsdom',
      setupFiles: './src/test-setup.ts',
      css: false,
    },
  }
})
