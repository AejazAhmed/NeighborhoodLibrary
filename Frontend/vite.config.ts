import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/books.BookService': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
      '/members.MemberService': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
      '/circulation.CirculationService': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
      '/authors.AuthorService': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
