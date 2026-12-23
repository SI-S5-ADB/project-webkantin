// Kelola akun (khusus admin): setujui, ubah peran, tolak/nonaktifkan, pulihkan,
// dan hapus dari daftar pengguna. Semua tombol baris akun sendiri dinonaktifkan
// supaya admin tidak mengunci dirinya sendiri.
import { useState } from 'react'
import { UsersRound } from 'lucide-react'
import { DITOLAK, LABEL_PERAN, MENUNGGU, PERAN } from '../peran'
import { hapusPengguna, simpanPeranPengguna } from '../stokService'
import { Modal } from '../ui'

const PERAN_SETUJU = ['kasir', 'operator']

// Email bisa sama (mis. satu orang daftar dua kali), jadi tiap baris menampilkan
// potongan UID + tanggal daftar supaya akun bisa dibedakan.
const idPendek = uid => String(uid || '').slice(-6) || '-'

const tanggalDaftar = waktu => {
  if (!waktu) return 'tanggal tidak tercatat'
  const d = typeof waktu.toDate === 'function' ? waktu.toDate() : new Date((waktu.seconds || 0) * 1000)
  if (!d || Number.isNaN(d.getTime())) return 'tanggal tidak tercatat'
  return 'daftar ' + d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Pengguna({ notify, saya, daftar }) {
  const [draft, setDraft] = useState({})
  const [konfirmasi, setKonfirmasi] = useState(null) // { jenis: 'tolak' | 'hapus', u }
  const [sibuk, setSibuk] = useState(false)

  const jumlahMenunggu = daftar.data.filter(u => u.role === MENUNGGU).length
  const peranBaris = u => draft[u.id] || (PERAN.includes(u.role) ? u.role : 'operator')
  const adalahSaya = u => u.id === saya

  const ubahPeran = async (u, role, pesan) => {
    try {
      await simpanPeranPengguna(u.id, role)
    } catch (err) {
      console.error('Gagal mengubah peran:', err)
      return notify('Gagal mengubah peran: ' + err.message)
    }
    daftar.muatUlang()
    notify(`${pesan} ${u.nama || u.email}: ${LABEL_PERAN[role]}`)
  }

  const jalankanKonfirmasi = async () => {
    const { jenis, u } = konfirmasi
    setSibuk(true)
    try {
      if (jenis === 'tolak') {
        await simpanPeranPengguna(u.id, DITOLAK)
        daftar.muatUlang()
        notify(`Akun ${u.nama || u.email} ditolak`)
      } else {
        await hapusPengguna(u.id)
        daftar.muatUlang()
        notify(`Akun ${u.nama || u.email} dihapus dari daftar pengguna`)
      }
      setKonfirmasi(null)
    } catch (err) {
      console.error('Gagal memproses akun:', err)
      notify('Gagal memproses akun: ' + err.message)
    }
    setSibuk(false)
  }

  const aksiBaris = u => {
    const diri = adalahSaya(u)
    if (u.role === MENUNGGU) {
      return (
        <div className="user-actions">
          <select
            aria-label={`Peran untuk ${u.nama || u.email || u.id}`}
            value={peranBaris(u)}
            disabled={diri}
            onChange={e => setDraft({ ...draft, [u.id]: e.target.value })}
          >
            {PERAN_SETUJU.map(p => (
              <option value={p} key={p}>
                {LABEL_PERAN[p]}
              </option>
            ))}
          </select>
          <button className="primary user-btn" disabled={diri} onClick={() => ubahPeran(u, peranBaris(u), 'Akun disetujui sebagai')}>
            Setujui
          </button>
          <button className="ghost user-btn danger" disabled={diri} onClick={() => setKonfirmasi({ jenis: 'tolak', u })}>
            Tolak
          </button>
        </div>
      )
    }
    if (u.role === DITOLAK) {
      return (
        <div className="user-actions">
          <button className="ghost user-btn" disabled={diri} onClick={() => ubahPeran(u, MENUNGGU, 'Akun dipulihkan, status')}>
            Pulihkan
          </button>
          <button className="ghost user-btn danger" disabled={diri} onClick={() => setKonfirmasi({ jenis: 'hapus', u })}>
            Hapus
          </button>
        </div>
      )
    }
    return (
      <div className="user-actions">
        <select
          aria-label={`Peran untuk ${u.nama || u.email || u.id}`}
          value={peranBaris(u)}
          disabled={diri}
          onChange={e => setDraft({ ...draft, [u.id]: e.target.value })}
        >
          {PERAN.map(p => (
            <option value={p} key={p}>
              {LABEL_PERAN[p]}
            </option>
          ))}
        </select>
        <button
          className="ghost user-btn"
          disabled={diri || peranBaris(u) === u.role}
          onClick={() => ubahPeran(u, peranBaris(u), 'Peran diubah menjadi')}
        >
          Simpan
        </button>
        <button className="ghost user-btn danger" disabled={diri} onClick={() => setKonfirmasi({ jenis: 'tolak', u })}>
          Tolak
        </button>
        <button className="ghost user-btn danger" disabled={diri} onClick={() => setKonfirmasi({ jenis: 'hapus', u })}>
          Hapus
        </button>
      </div>
    )
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <UsersRound />
        </div>
        <div>
          <h2>Pengguna & peran</h2>
          <p>
            Peran menentukan menu yang bisa dibuka dan juga dibatasi di Firestore Rules.
            {jumlahMenunggu > 0 && ` ${jumlahMenunggu} akun menunggu persetujuan.`}
          </p>
        </div>
      </div>
      {daftar.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat pengguna: {daftar.error}</p>}
      <div className="card table-card">
        <table className="tabel-akun">
          <caption className="sr-only">Daftar akun pengguna beserta peran dan tindakan</caption>
          <thead>
            <tr>
              <th scope="col">NAMA</th>
              <th scope="col">EMAIL</th>
              <th scope="col">PERAN</th>
              <th scope="col">TINDAKAN</th>
            </tr>
          </thead>
          <tbody>
            {daftar.data.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {daftar.loading ? 'Memuat data...' : 'Belum ada akun yang tercatat. Akun akan tercatat setelah mendaftar.'}
                </td>
              </tr>
            )}
            {daftar.data.map(u => (
              <tr key={u.id}>
                <td>
                  <b>{u.nama || '-'}</b>
                  {adalahSaya(u) && (
                    <span className="tag" style={{ marginLeft: 8 }}>
                      Akun ini
                    </span>
                  )}
                  <small className="user-meta">
                    ID …{idPendek(u.id)} · {tanggalDaftar(u.waktu)}
                  </small>
                </td>
                <td>{u.email || '-'}</td>
                <td>
                  <span className={'tag peran-tag' + (u.role === DITOLAK ? ' ditolak' : '')}>
                    {LABEL_PERAN[u.role] || LABEL_PERAN[MENUNGGU]}
                  </span>
                </td>
                <td>{aksiBaris(u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
        Akun baru berstatus Menunggu: pilih peran lalu tekan Setujui. Tolak = akun tidak bisa membuka
        aplikasi tetapi tetap tercatat; Pulihkan mengembalikannya ke status Menunggu. Hapus hanya
        menghapus catatan akun di aplikasi.
      </p>

      {konfirmasi && (
        <Modal
          title={konfirmasi.jenis === 'hapus' ? 'Hapus akun ini?' : 'Tolak akun ini?'}
          close={() => !sibuk && setKonfirmasi(null)}
        >
          <p className="modal-note">
            <b>{konfirmasi.u.nama || konfirmasi.u.email}</b> ({konfirmasi.u.email || '-'})
          </p>
          {konfirmasi.jenis === 'hapus' ? (
            <>
              <p className="modal-note">
                Catatan akun di aplikasi dihapus, termasuk perannya. Data lain tidak berubah: transaksi
                lama tetap ada karena nama kasir tersimpan sebagai teks di transaksi.
              </p>
              <p className="modal-note">
                Akun login tetap ada di Firebase Authentication dan bisa muncul lagi bila yang
                bersangkutan masuk. Untuk menghapus total, buka Firebase Console → Authentication.
              </p>
            </>
          ) : (
            <p className="modal-note">
              Akun tidak bisa membuka aplikasi setelah ditolak. Statusnya bisa dipulihkan kembali ke
              Menunggu kapan saja.
            </p>
          )}
          <div className="modal-aksi">
            <button type="button" className="ghost user-btn" disabled={sibuk} onClick={() => setKonfirmasi(null)}>
              Batal
            </button>
            <button type="button" className="primary user-btn" disabled={sibuk} onClick={jalankanKonfirmasi}>
              {sibuk ? 'Memproses...' : konfirmasi.jenis === 'hapus' ? 'Hapus akun' : 'Tolak akun'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
