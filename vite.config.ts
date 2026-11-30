import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load all variables from .env files, including unprefixed ones (e.g. PORT).
  const env = loadEnv(mode, process.cwd(), '')
  // The HR API owns :3000; the frontend defaults to :3001 to avoid it.
  const port = Number(env.PORT) || 3001

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port,
      // Fail fast if the configured port is taken instead of silently bumping.
      strictPort: true,
    },
    preview: {
      port,
      strictPort: true,
    },
  }
})
