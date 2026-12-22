// State & aksi halaman Login: masuk email, masuk Google (popup → redirect),
// daftar, dan lupa kata sandi. Logikanya sama dengan versi di Login.jsx.
import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../firebase'
import { catatPenggunaGoogle, pesanError, pesanGalatGoogle } from './pesan'

// GoogleAuthProvider + signInWithPopup/Redirect diambil dari modul firebase/auth
// yang sudah dimuat untuk form email. Referensinya disiapkan sekali di sini
// supaya klik tombol Google tetap memanggil signInWithPopup tanpa await lebih
// dulu (syarat agar browser tidak memblokir popup).
let modAuth = null
import('firebase/auth').then(m => {
  modAuth = m
})

export function useLogin(galatAwal = '') {
  const [mode, setMode] = useState('masuk') // masuk | daftar | lupa
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(galatAwal) // galat dari getRedirectResult
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const gantiMode = m => {
    setMode(m)
    setError('')
    setInfo('')
  }

  async function masuk(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      // berhasil: onAuthStateChanged di main.jsx otomatis menampilkan aplikasi
    } catch (err) {
      setError(pesanError(err.code))
      setLoading(false)
    }
  }

  // Masuk dengan Google. Akun baru langsung dicatat di users/{uid} dengan role
  // "menunggu" lewat daftarkanPengguna, jadi alurnya sama dengan daftar manual:
  // halaman "Menunggu persetujuan admin" sampai admin memilih peran.
  async function masukGoogle() {
    setError('')
    setInfo('')
    setLoading(true)
    // Modul auth sudah dimuat halaman ini (form email); kalau belum siap,
    // ambil sekarang. Tidak ada await lain sebelum signInWithPopup.
    const lib = modAuth || (await import('firebase/auth'))
    const provider = new lib.GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      // Wajib: signInWithPopup dipanggil langsung dari handler klik, tanpa await
      // sebelumnya, agar browser masih menganggapnya tindakan pengguna.
      const cred = await lib.signInWithPopup(auth, provider)
      await catatPenggunaGoogle(cred.user)
    } catch (err) {
      if (err.code === 'auth/popup-blocked') {
        // Popup diblokir: lanjutkan dengan alur redirect halaman penuh.
        setInfo('Jendela masuk Google diblokir browser. Mengalihkan ke halaman masuk Google…')
        try {
          await lib.signInWithRedirect(auth, provider)
          return
        } catch (err2) {
          setInfo('')
          setError(pesanGalatGoogle(err2))
          setLoading(false)
          return
        }
      }
      setError(pesanGalatGoogle(err))
      setLoading(false)
    }
  }

  async function daftar(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    const bersih = nama.trim()
    if (!bersih) return setError('Nama wajib diisi')
    if (password.length < 6) return setError('Kata sandi minimal 6 karakter')
    setLoading(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
      await updateProfile(cred.user, { displayName: bersih })
      // Dokumen users/{uid} berperan "menunggu": belum bisa membuka menu apa pun.
      // stokService diambil saat mendaftar saja (bukan saat halaman dimuat).
      const { daftarkanPengguna } = await import('../stokService')
      await daftarkanPengguna({ uid: cred.user.uid, email: cred.user.email || email.trim(), nama: bersih })
    } catch (err) {
      // Akun sudah terbuat tapi dokumen peran gagal: usePeran akan membuatnya lagi.
      setError(pesanError(err.code))
      setLoading(false)
    }
  }

  async function lupa(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setInfo(`Tautan atur ulang kata sandi dikirim ke ${email.trim()}. Periksa kotak masuk dan spam.`)
    } catch (err) {
      setError(pesanError(err.code))
    }
    setLoading(false)
  }

  const judul = mode === 'daftar' ? 'Buat akun baru' : mode === 'lupa' ? 'Lupa kata sandi' : 'Masuk untuk melanjutkan'
  const subjudul =
    mode === 'daftar'
      ? 'Akun baru bisa dipakai setelah disetujui admin.'
      : mode === 'lupa'
        ? 'Masukkan email akun, kami kirim tautan pengaturan ulang.'
        : null
  const onSubmit = mode === 'daftar' ? daftar : mode === 'lupa' ? lupa : masuk
  const tombol = mode === 'daftar' ? 'Daftar' : mode === 'lupa' ? 'Kirim tautan' : 'Masuk'

  return {
    mode,
    gantiMode,
    nama,
    setNama,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    error,
    info,
    loading,
    masukGoogle,
    onSubmit,
    judul,
    subjudul,
    tombol,
  }
}
