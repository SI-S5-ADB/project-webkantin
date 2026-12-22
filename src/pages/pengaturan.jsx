// Halaman Pengaturan: tab AKUN untuk semua peran, tab TOKO khusus admin.
import { useState } from 'react'
import { UserRound, Store } from 'lucide-react'
import AkunTab from '../components/pengaturan/AkunTab'
import TokoTab from '../components/pengaturan/TokoTab'
import { useToko } from '../hooks/usePengaturan'

export default function Pengaturan({ user, role, namaAwal, setNama, notify, suara }) {
  const [tab, setTab] = useState('akun')
  const toko = useToko()

  // Guard render: tab TOKO hanya dibuat untuk admin, bukan sekadar disembunyikan.
  const bolehToko = role === 'admin'
  const tabAktif = tab === 'toko' && bolehToko ? 'toko' : 'akun'

  return (
    <section className="content">
      <div className="pengaturan-kepala">
        <h2>Pengaturan</h2>
        <p>Akun Anda dan pengaturan toko.</p>
      </div>

      <div className="pengaturan-tab" role="tablist" aria-label="Bagian pengaturan">
        <button
          type="button"
          role="tab"
          aria-selected={tabAktif === 'akun'}
          className={tabAktif === 'akun' ? 'aktif' : ''}
          onClick={() => setTab('akun')}
        >
          <UserRound size={16} /> Akun
        </button>
        {bolehToko && (
          <button
            type="button"
            role="tab"
            aria-selected={tabAktif === 'toko'}
            className={tabAktif === 'toko' ? 'aktif' : ''}
            onClick={() => setTab('toko')}
          >
            <Store size={16} /> Toko
          </button>
        )}
      </div>

      {tabAktif === 'akun' ? (
        <AkunTab user={user} namaAwal={namaAwal} onSaved={setNama} notify={notify} suara={suara} />
      ) : (
        <TokoTab toko={toko} notify={notify} />
      )}
    </section>
  )
}
