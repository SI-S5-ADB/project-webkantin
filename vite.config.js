import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Pisah chunk supaya halaman login tidak ikut menarik Firestore:
// firebase/app, firebase/auth, dan firebase/firestore berdiri sendiri.
const WAJIB = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

export default defineConfig(({ mode }) => {
  // Build tanpa konfigurasi Firebase menghasilkan aplikasi yang crash
  // "No Firebase App '[DEFAULT]' has been created" saat dipakai. Lebih baik
  // gagal di sini daripada diam-diam men-deploy aplikasi rusak (mis. CI tanpa
  // repository secrets).
  const env = loadEnv(mode, process.cwd(), '')
  const kurang = WAJIB.filter(k => !env[k])
  if (kurang.length) {
    throw new Error(
      `Konfigurasi Firebase belum diisi: ${kurang.join(', ')}. ` +
        'Isi di .env (lokal) atau repository secrets (CI) sebelum build.'
    )
  }

  return {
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
  }
})
