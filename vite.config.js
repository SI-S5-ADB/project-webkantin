import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pisah chunk supaya halaman login tidak ikut menarik Firestore:
// firebase/app, firebase/auth, dan firebase/firestore berdiri sendiri.
export default defineConfig({
  plugins: [react()],
  build: {
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) return 'firebase-firestore'
          if (id.includes('@firebase/auth') || id.includes('firebase/auth')) return 'firebase-auth'
          if (
            id.includes('@firebase/app') ||
            id.includes('firebase/app') ||
            id.includes('@firebase/component') ||
            id.includes('@firebase/util') ||
            id.includes('@firebase/logger')
          ) {
            return 'firebase-app'
          }
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) return 'react'
        },
      },
    },
  },
})
