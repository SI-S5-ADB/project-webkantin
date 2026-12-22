// Kartu penolakan akses: ditampilkan (bukan redirect) supaya penolakan terlihat.
import { LABEL_PERAN } from '../peran'

export default function AksesDitolak({ role, setView }) {
  return (
    <section className="content">
      <div className="card" style={{ padding: 28 }}>
        <h3>Akses ditolak</h3>
        <p style={{ margin: '8px 0 14px', color: '#666' }}>
          Peran {LABEL_PERAN[role]} tidak memiliki izin untuk membuka halaman ini.
        </p>
        <button className="ghost" onClick={() => setView('dashboard')}>
          Kembali ke Dashboard
        </button>
      </div>
    </section>
  )
}
