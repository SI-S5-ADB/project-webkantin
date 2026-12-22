import { useState } from 'react'
import { LABEL_PERAN, MENUNGGU, PERAN } from '../peran'
import { simpanPeranPengguna } from '../stokService'
import {
  UsersRound,
} from 'lucide-react'

// REV-001: admin mengatur peran akun. Akun yang mendaftar sendiri berstatus
// "Menunggu" dan baru bisa dipakai setelah disetujui di sini. Peran ini yang
// dibaca aplikasi dan dipakai Firestore Rules, jadi tidak bisa diakali dari
// sisi tampilan.
export default function Pengguna({ notify, saya, daftar }) {
  const [draft, setDraft] = useState({})
  const jumlahMenunggu = daftar.data.filter(u => (u.role || MENUNGGU) === MENUNGGU).length

  // Baris akun menunggu default ke Operator supaya admin cukup menekan Setujui.
  const peranBaris = u => draft[u.id] || (PERAN.includes(u.role) ? u.role : 'operator')

  const simpan = async (u, pesan) => {
    const role = peranBaris(u)
    try {
      await simpanPeranPengguna(u.id, role)
    } catch (err) {
      console.error('Gagal mengubah peran:', err)
      return notify('Gagal mengubah peran: ' + err.message)
    }
    daftar.muatUlang()
    notify(`${pesan} ${u.nama || u.email}: ${LABEL_PERAN[role]}`)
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
        <table>
          <thead>
            <tr>
              <th>NAMA</th>
              <th>EMAIL</th>
              <th>PERAN</th>
              <th></th>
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
            {daftar.data.map(u => {
              const role = peranBaris(u)
              const menunggu = (u.role || MENUNGGU) === MENUNGGU
              return (
                <tr key={u.id}>
                  <td>
                    <b>{u.nama || '-'}</b>
                    {u.id === saya && <span className="tag" style={{ marginLeft: 8 }}>Akun ini</span>}
                  </td>
                  <td>{u.email || '-'}</td>
                  <td>
                    <select
                      aria-label={`Peran untuk ${u.nama || u.email || u.id}`}
                      value={role}
                      onChange={e => setDraft({ ...draft, [u.id]: e.target.value })}
                    >
                      {PERAN.map(p => (
                        <option value={p} key={p}>
                          {LABEL_PERAN[p]}
                        </option>
                      ))}
                    </select>
                    {menunggu && <span className="tag" style={{ marginLeft: 8 }}>Menunggu</span>}
                  </td>
                  <td>
                    {menunggu ? (
                      <button className="ghost" onClick={() => simpan(u, 'Akun disetujui sebagai')}>
                        Setujui
                      </button>
                    ) : (
                      <button className="ghost" disabled={role === u.role} onClick={() => simpan(u, 'Peran diubah menjadi')}>
                        Simpan
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
        Akun baru mendaftar lewat halaman Daftar dan berstatus Menunggu: belum bisa membuka menu apa pun.
        Pilih peran lalu tekan Setujui untuk mengaktifkannya.
      </p>
    </section>
  )
}
