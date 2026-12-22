// Menu profil kecil di header: nama, peran, Pengaturan, Keluar.
import { signOut } from 'firebase/auth'
import { ChevronDown, LogOut, Settings } from 'lucide-react'
import { auth } from '../firebase'
import { LABEL_PERAN } from '../peran'
import { inisial } from '../nav'

export default function ProfilMenu({ buka, setBuka, peran, role, namaTampil, kePengaturan }) {
  return (
    <div className="profil-wrap">
      <button
        type="button"
        className="role-badge"
        onClick={() => setBuka(v => !v)}
        aria-haspopup="menu"
        aria-expanded={buka}
        aria-label="Akun dan peran"
        title="Akun dan peran"
      >
        <span className="role-teks">{peran.loading ? 'Memuat peran...' : LABEL_PERAN[role]}</span>
        <span className="role-initial" aria-hidden="true">{inisial(namaTampil)}</span>
        <ChevronDown size={13} />
      </button>
      {buka && (
        <div className="profil-pop" role="menu">
          <b>{namaTampil}</b>
          <span>{LABEL_PERAN[role]}</span>
          <button
            type="button"
            onClick={() => {
              setBuka(false)
              kePengaturan()
            }}
          >
            <Settings size={15} /> Pengaturan
          </button>
          <button
            type="button"
            className="keluar"
            onClick={() => {
              setBuka(false)
              signOut(auth)
            }}
          >
            <LogOut size={15} /> Keluar
          </button>
        </div>
      )}
    </div>
  )
}
