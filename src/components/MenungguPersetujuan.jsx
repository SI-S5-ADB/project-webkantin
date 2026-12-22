// Akun dengan peran "menunggu": satu halaman saja, tanpa menu, plus tombol keluar.
import { useEffect } from 'react'
import { signOut } from 'firebase/auth'
import { LogOut } from 'lucide-react'
import { auth } from '../firebase'

export default function MenungguPersetujuan({ nama, email, error, periksa }) {
  // Periksa ulang berkala supaya akun langsung masuk setelah admin menyetujui.
  useEffect(() => {
    const t = setInterval(periksa, 20000)
    return () => clearInterval(t)
  }, [periksa])

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--merah-lembut)', padding: 16 }}>
      <div
        style={{
          width: '100%', maxWidth: 380, background: '#fff', borderRadius: 16, padding: 28,
          boxShadow: '0 8px 30px rgba(0,0,0,.08)', display: 'grid', gap: 12, textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40 }}>⏳</div>
        <h2 style={{ margin: 0 }}>Menunggu persetujuan admin</h2>
        <p style={{ margin: 0, color: '#666', fontSize: 14 }}>
          Akun <b>{nama}</b> ({email}) sudah terdaftar, tetapi belum punya akses. Admin akan memilih
          peran untuk akun ini. Halaman ini otomatis terbuka setelah disetujui.
        </p>
        {error && <p style={{ margin: 0, color: 'var(--peringatan)', fontSize: 13 }}>Gagal memeriksa status: {error}</p>}
        <button
          type="button"
          onClick={() => signOut(auth)}
          style={{
            padding: 12, border: 0, borderRadius: 10, background: 'var(--merah)', color: '#fff',
            fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: 8,
          }}
        >
          <LogOut size={18} /> Keluar
        </button>
        <button type="button" onClick={periksa} style={{ background: 'none', border: 0, color: 'var(--merah-tua)', fontSize: 13, cursor: 'pointer' }}>
          Periksa status sekarang
        </button>
      </div>
    </div>
  )
}
