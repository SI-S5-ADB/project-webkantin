// Akun dengan peran "ditolak": satu kartu saja, tanpa menu, header, atau lonceng.
// Akun ini tidak kembali menjadi "menunggu" saat login lagi (rules + peranSah).
import { signOut } from 'firebase/auth'
import { LogOut, ShieldAlert } from 'lucide-react'
import { auth } from '../firebase'

export default function Ditolak({ nama, email, periksa }) {
  return (
    <main className="tolak-page">
      <div className="tolak-card">
        <div className="tolak-ikon">
          <ShieldAlert size={30} />
        </div>
        <h2>Pendaftaran Anda ditolak</h2>
        <p>
          Akun <b>{nama || email || 'ini'}</b> tidak diberi akses ke aplikasi. Hubungi admin toko bila
          menurut Anda ini keliru; admin dapat memulihkan akun agar bisa ditinjau lagi.
        </p>
        <button type="button" className="primary tolak-keluar" onClick={() => signOut(auth)}>
          <LogOut size={18} /> Keluar
        </button>
        {periksa && (
          <button type="button" className="tolak-periksa" onClick={periksa}>
            Periksa status sekarang
          </button>
        )}
      </div>
    </main>
  )
}
