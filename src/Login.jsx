import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { Eye, EyeOff } from 'lucide-react'
import { daftarkanPengguna } from './stokService'

const pesanError = code => {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah'
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'Format email tidak valid'
    case 'auth/email-already-in-use':
      return 'Email sudah terdaftar. Silakan masuk atau pakai email lain'
    case 'auth/weak-password':
      return 'Kata sandi minimal 6 karakter'
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi'
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah'
    default:
      return 'Gagal memproses. Coba lagi'
  }
}

const s = {
  page: { minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#fff7ee', padding: 16 },
  card: {
    width: '100%', maxWidth: 380, background: '#fff', borderRadius: 16, padding: 28,
    boxShadow: '0 8px 30px rgba(0,0,0,.08)', display: 'grid', gap: 14, fontFamily: 'inherit',
  },
  input: { width: '100%', padding: '11px 12px', border: '1px solid #e5d5c5', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  passwordWrapper: { position: 'relative', display: 'flex', alignItems: 'center', width: '100%' },
  passwordInput: { width: '100%', padding: '11px 40px 11px 12px', border: '1px solid #e5d5c5', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  eyeButton: {
    position: 'absolute', right: 10, background: 'none', border: 'none', cursor: 'pointer',
    padding: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888',
  },
  button: { padding: 12, border: 0, borderRadius: 10, background: '#d68c55', color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  error: { color: '#c0392b', fontSize: 14, margin: 0 },
  info: { color: '#2f6b4f', fontSize: 14, margin: 0 },
  linkRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 },
  link: { background: 'none', border: 0, padding: 0, color: '#b06b38', fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left' },
}

export default function Login() {
  const [mode, setMode] = useState('masuk') // masuk | daftar | lupa
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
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
      await signInWithEmailAndPassword(getAuth(), email.trim(), password)
      // berhasil: onAuthStateChanged di main.jsx otomatis menampilkan aplikasi
    } catch (err) {
      setError(pesanError(err.code))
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
      const cred = await createUserWithEmailAndPassword(getAuth(), email.trim(), password)
      await updateProfile(cred.user, { displayName: bersih })
      // Dokumen users/{uid} berperan "menunggu": belum bisa membuka menu apa pun.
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
      await sendPasswordResetEmail(getAuth(), email.trim())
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

  return (
    <div style={s.page}>
      <form style={s.card} onSubmit={onSubmit}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 40 }}>🏪</div>
          <h2 style={{ margin: '4px 0 0' }}>Biber Food & Drink</h2>
          <p style={{ margin: '4px 0 0', color: '#777' }}>{judul}</p>
          {subjudul && <p style={{ margin: '6px 0 0', color: '#999', fontSize: 13 }}>{subjudul}</p>}
        </div>

        {mode === 'daftar' && (
          <input style={s.input} type="text" placeholder="Nama" value={nama}
            onChange={e => setNama(e.target.value)} required autoFocus />
        )}
        <input style={s.input} type="email" placeholder="Email" value={email}
          onChange={e => setEmail(e.target.value)} required autoFocus={mode !== 'daftar'} />
        {mode !== 'lupa' && (
          <div style={s.passwordWrapper}>
            <input
              style={s.passwordInput}
              type={showPassword ? 'text' : 'password'}
              placeholder="Kata sandi"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={mode === 'daftar' ? 6 : undefined}
            />
            <button
              type="button"
              style={s.eyeButton}
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        )}

        {error && <p style={s.error}>{error}</p>}
        {info && <p style={s.info}>{info}</p>}

        <button style={s.button} type="submit" disabled={loading}>
          {loading ? 'Memproses...' : tombol}
        </button>

        <div style={s.linkRow}>
          {mode === 'masuk' ? (
            <>
              <button type="button" style={s.link} onClick={() => gantiMode('daftar')}>
                Belum punya akun? Daftar
              </button>
              <button type="button" style={s.link} onClick={() => gantiMode('lupa')}>
                Lupa kata sandi?
              </button>
            </>
          ) : (
            <button type="button" style={s.link} onClick={() => gantiMode('masuk')}>
              Kembali ke halaman masuk
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
