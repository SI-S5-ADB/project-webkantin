import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { Check, Eye, EyeOff } from 'lucide-react'
import { auth } from './firebase'

// GoogleAuthProvider + signInWithPopup/Redirect diambil dari modul firebase/auth
// yang sudah dimuat untuk form email. Referensinya disiapkan sekali di sini
// supaya klik tombol Google tetap memanggil signInWithPopup tanpa await lebih
// dulu (syarat agar browser tidak memblokir popup).
let modAuth = null
import('firebase/auth').then(m => {
  modAuth = m
})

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
    // Masuk dengan Google (GoogleAuthProvider + signInWithPopup)
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela masuk Google ditutup. Coba lagi bila ingin memakai akun Google'
    case 'auth/popup-blocked':
      return 'Jendela masuk Google diblokir browser. Izinkan popup untuk situs ini, lalu coba lagi'
    case 'auth/operation-not-allowed':
      return 'Masuk dengan Google belum diaktifkan untuk aplikasi ini. Hubungi admin'
    case 'auth/unauthorized-domain':
      return 'Alamat situs ini belum diizinkan untuk masuk dengan Google. Hubungi admin'
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan kata sandi. Masuk dengan email dan kata sandi, atau pakai "Lupa kata sandi"'
    default:
      return 'Gagal memproses. Coba lagi'
  }
}

// Pesan galat masuk Google: kasus email sudah terdaftar dengan metode lain
// menyertakan alamat emailnya supaya pengguna tahu harus masuk dengan apa.
export function pesanGalatGoogle(err) {
  if (err?.code === 'auth/account-exists-with-different-credential') {
    const email = err.customData?.email || ''
    return `Email ${email} sudah terdaftar dengan kata sandi. Silakan masuk dengan email dan kata sandi, atau pakai "Lupa kata sandi".`
  }
  return pesanError(err?.code)
}

// Catat akun Google di users/{uid} dengan role "menunggu". Dipakai jalur popup
// (Login) dan jalur redirect (getRedirectResult di main.jsx). Gagal menulis
// bukan masalah: usePeran di main.jsx membuat dokumennya saat aplikasi dimuat.
export async function catatPenggunaGoogle(u) {
  if (!u) return
  const nama = u.displayName || (u.email || '').split('@')[0]
  try {
    // stokService (dan Firestore) baru diambil saat benar-benar menulis,
    // supaya halaman login tidak memuat Firestore.
    const { daftarkanPengguna } = await import('./stokService')
    await daftarkanPengguna({ uid: u.uid, email: u.email || '', nama })
  } catch (err) {
    console.error('Gagal mencatat pengguna Google:', err)
  }
}

const s = {
  input: { width: '100%', padding: '11px 12px', border: '1px solid var(--line)', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  passwordWrapper: { position: 'relative', display: 'flex', alignItems: 'center', width: '100%' },
  passwordInput: { width: '100%', padding: '11px 40px 11px 12px', border: '1px solid var(--line)', borderRadius: 10, fontSize: 15, boxSizing: 'border-box' },
  eyeButton: {
    position: 'absolute', right: 10, background: 'none', border: 'none', cursor: 'pointer',
    padding: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)',
  },
  button: { padding: 12, border: 0, borderRadius: 10, background: 'var(--merah)', color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  error: { color: 'var(--peringatan)', fontSize: 14, margin: 0 },
  info: { color: 'var(--green)', fontSize: 14, margin: 0 },
  pemisah: { display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 12 },
  garis: { flex: 1, height: 1, background: 'var(--line)' },
  google: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 11,
    border: '1px solid var(--line)', borderRadius: 10, background: '#fff', color: 'var(--ink)',
    fontSize: 15, fontWeight: 600, cursor: 'pointer',
  },
  linkRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 },
  link: { background: 'none', border: 0, padding: 0, color: 'var(--merah-tua)', fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left' },
}

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.4 17.6 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.1h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.4-4.1 6.6-10.1 6.6-17.2z"
    />
    <path
      fill="#FBBC05"
      d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.2 0 11.5-2 15.5-5.6l-7.6-5.9c-2 1.4-4.7 2.4-7.9 2.4-6.4 0-11.7-3.9-13.6-9.3l-7.8 6.1C6.5 42.6 14.6 48 24 48z"
    />
  </svg>
)

export default function Login({ galatAwal = '' }) {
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
      const { daftarkanPengguna } = await import('./stokService')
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

  return (
    <div className="masuk-page">
      <div className="masuk-card">
        <form className="masuk-form" onSubmit={onSubmit}>
          <div style={{ textAlign: 'center' }}>
            <img
              className="masuk-logo"
              src="/img/logo-biber.jpg"
              width="96"
              height="96"
              fetchPriority="high"
              alt="Logo Biber Food & Drink"
            />
            <h2 style={{ margin: '6px 0 0' }}>Biber Food & Drink</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--muted)' }}>{judul}</p>
            {subjudul && <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: 13 }}>{subjudul}</p>}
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

          {mode === 'masuk' && (
            <>
              <div style={s.pemisah}>
                <span style={s.garis} />
                atau
                <span style={s.garis} />
              </div>
              <button type="button" style={s.google} onClick={masukGoogle} disabled={loading}>
                <GoogleMark /> Masuk dengan Google
              </button>
            </>
          )}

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

        {/* Panel promosi: hanya desktop (>=768px), disembunyikan di HP */}
        <aside className="masuk-panel">
          <img src="/img/logo-biber-wide.jpg" width="150" height="76" alt="Biber Food & Drink" />
          <div>
            <h2>Kelola kantin lebih mudah</h2>
            <p>Satu aplikasi untuk kasir, stok, dan laporan harian.</p>
          </div>
          <ul>
            <li>
              <Check size={17} aria-hidden="true" />
              <div>
                <b>Kasir cepat</b>
                <span>Total dan kembalian dihitung otomatis</span>
              </div>
            </li>
            <li>
              <Check size={17} aria-hidden="true" />
              <div>
                <b>Stok terpantau</b>
                <span>Peringatan stok menipis dan barang masuk</span>
              </div>
            </li>
            <li>
              <Check size={17} aria-hidden="true" />
              <div>
                <b>Laporan otomatis</b>
                <span>Omzet, biaya operasional, dan laba bersih</span>
              </div>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
