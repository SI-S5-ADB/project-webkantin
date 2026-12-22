// Baris tautan bawah form: daftar/lupa (mode masuk) atau kembali (mode lain).
import { s } from '../../auth/loginStyles'

export default function NavigasiBawah({ mode, gantiMode }) {
  return (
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
  )
}
