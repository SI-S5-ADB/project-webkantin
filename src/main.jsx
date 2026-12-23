// Titik masuk: menangani sesi Firebase, menampilkan Login, lalu memuat App
// (shell + halaman) secara lazy. Halaman login tidak ikut menarik kode App.
import { Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { getRedirectResult, onAuthStateChanged } from 'firebase/auth'
import { auth, isFirebaseConfigured } from './firebase'
import Login from './Login'
import ErrorBoundary from './components/ErrorBoundary'
import { catatPenggunaGoogle, pesanGalatGoogle } from './auth/pesan'
import './style.css'

const App = lazy(() => import('./App'))

function Root() {
  const [user, setUser] = useState(null)
  const [galatMasuk, setGalatMasuk] = useState('')

  useEffect(() => {
    if (!auth) return
    const unsub = onAuthStateChanged(auth, u => setUser(u))
    return unsub
  }, [])

  // Hasil signInWithRedirect (dipakai bila popup Google diblokir browser)
  // diproses sekali saat halaman dimuat: akun baru dicatat sebagai "menunggu",
  // dan galatnya (mis. email sudah terdaftar dengan kata sandi) ditampilkan
  // di halaman masuk. Ditunda sampai browser idle: Firebase Auth memuat iframe
  // __/auth/iframe + gapi yang, kalau dijalankan langsung, menambah TBT dan
  // menunda LCP halaman login.
  useEffect(() => {
    if (!auth) return
    const jalan = () =>
      getRedirectResult(auth)
        .then(hasil => {
          if (hasil?.user) catatPenggunaGoogle(hasil.user)
        })
        .catch(err => setGalatMasuk(pesanGalatGoogle(err)))
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(jalan, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(jalan, 1200)
    return () => clearTimeout(id)
  }, [])

  // Form masuk digambar langsung tanpa menunggu inisialisasi Firebase Auth:
  // kalau ternyata ada sesi tersimpan, onAuthStateChanged mengisi `user` dan App
  // (lazy) menggantikan form ini. Ini memangkas LCP ~2 detik.
  if (!isFirebaseConfigured) {
    return (
      <div className="galat-render" role="alert">
        <h2>Konfigurasi Firebase belum diisi</h2>
        <p>
          Build ini tidak membawa kredensial Firebase (VITE_FIREBASE_API_KEY, AUTH_DOMAIN, PROJECT_ID,
          APP_ID). Isi berkas <code>.env</code> untuk build lokal atau repository secrets untuk CI,
          lalu build ulang.
        </p>
      </div>
    )
  }
  if (!user) {
    return (
      <ErrorBoundary onPulih={() => window.location.reload()}>
        <Login galatAwal={galatMasuk} />
      </ErrorBoundary>
    )
  }
  return (
    <ErrorBoundary onPulih={() => window.location.reload()}>
      <Suspense fallback={<div style={{ padding: 24 }}>Memuat...</div>}>
        <App user={user} />
      </Suspense>
    </ErrorBoundary>
  )
}

createRoot(document.getElementById('root')).render(<Root />)

// Service worker (hanya build produksi): aplikasi bisa dibuka ulang tanpa
// internet. Didaftarkan saat idle supaya tidak menunda render awal.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const daftar = () =>
    navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW gagal didaftarkan:', err))
  if (window.requestIdleCallback) window.requestIdleCallback(daftar, { timeout: 4000 })
  else setTimeout(daftar, 2000)
}
