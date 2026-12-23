import { useState, useMemo } from 'react'
import { awalPeriode, kunciTanggal } from '../laporan'
import { usePengeluaran, totalPengeluaran } from '../pengeluaran'
import { simpanPengeluaran, ubahPengeluaran, hapusPengeluaran } from '../stokService'
import { format } from '../ui'
import {
  Trash2,
  WalletCards,
  Pencil,
} from 'lucide-react'

// REV-003: Biaya operasional di luar HPP (bensin, biaya pasar, dll).
export default function Expenses({ notify }) {
  const [periode, setPeriode] = useState('bulanan')
  const dari = useMemo(() => awalPeriode(periode), [periode])
  const list = usePengeluaran(dari)
  const [edit, setEdit] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ tanggal: kunciTanggal(new Date()), keterangan: '', nominal: '' })

  const total = totalPengeluaran(list.data)

  const simpan = async () => {
    const keterangan = form.keterangan.trim()
    const nominal = Math.round(Number(form.nominal))
    if (!form.tanggal) return notify('Tanggal wajib diisi')
    if (!keterangan) return notify('Keterangan wajib diisi')
    if (!(nominal > 0)) return notify('Nominal harus lebih dari 0')
    setSaving(true)
    try {
      if (edit) await ubahPengeluaran(edit.id, { tanggal: form.tanggal, keterangan, nominal })
      else await simpanPengeluaran({ tanggal: form.tanggal, keterangan, nominal })
    } catch (err) {
      console.error('Gagal menyimpan pengeluaran:', err)
      setSaving(false)
      return notify('Gagal menyimpan pengeluaran: ' + err.message)
    }
    setSaving(false)
    setEdit(null)
    setForm(f => ({ ...f, keterangan: '', nominal: '' }))
    list.muatUlang()
    notify(edit ? 'Pengeluaran berhasil diperbarui' : 'Pengeluaran berhasil dicatat')
  }

  const mulaiEdit = x => {
    setEdit(x)
    setForm({ tanggal: x.tanggal || kunciTanggal(new Date()), keterangan: x.keterangan || '', nominal: String(x.nominal || '') })
  }

  const hapus = async x => {
    if (!window.confirm(`Hapus pengeluaran "${x.keterangan}" sebesar ${format(x.nominal)}?`)) return
    try {
      await hapusPengeluaran(x.id)
    } catch (err) {
      console.error('Gagal menghapus pengeluaran:', err)
      return notify('Gagal menghapus pengeluaran: ' + err.message)
    }
    if (edit?.id === x.id) {
      setEdit(null)
      setForm(f => ({ ...f, keterangan: '', nominal: '' }))
    }
    list.muatUlang()
    notify('Pengeluaran dihapus')
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <WalletCards />
        </div>
        <div>
          <h2>Biaya operasional</h2>
          <p>Catat pengeluaran di luar harga pokok barang. Ikut mengurangi keuntungan bersih di Laporan.</p>
        </div>
        <div className="period">
          {[
            ['harian', 'Harian'],
            ['mingguan', 'Mingguan'],
            ['bulanan', 'Bulanan'],
            ['tahunan', 'Tahunan'],
          ].map(([k, t]) => (
            <button key={k} className={periode === k ? 'selected' : ''} onClick={() => setPeriode(k)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="card form-card">
        <div className="form-grid">
          <label>
            Tanggal
            <input type="date" value={form.tanggal} onChange={e => setForm({ ...form, tanggal: e.target.value })} />
          </label>
          <label>
            Keterangan
            <input
              placeholder="Contoh: bensin, biaya ke pasar"
              value={form.keterangan}
              onChange={e => setForm({ ...form, keterangan: e.target.value })}
            />
          </label>
          <label>
            Nominal (Rp)
            <input type="number" min="1" value={form.nominal} onChange={e => setForm({ ...form, nominal: e.target.value })} />
          </label>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="primary save" onClick={simpan} disabled={saving}>
            {saving ? 'Menyimpan...' : edit ? 'Simpan perubahan' : 'Simpan pengeluaran'}
          </button>
          {edit && (
            <button
              className="ghost"
              onClick={() => {
                setEdit(null)
                setForm(f => ({ ...f, keterangan: '', nominal: '' }))
              }}
            >
              Batal edit
            </button>
          )}
        </div>
      </div>
      {list.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat pengeluaran: {list.error}</p>}
      <div className="card table-card">
        <div className="card-head">
          <div>
            <h3>Rekap pengeluaran</h3>
            <p>
              {periode === 'harian' ? 'Hari ini' : periode === 'mingguan' ? '7 hari terakhir' : periode === 'bulanan' ? 'Bulan ini' : 'Tahun ini'} ·{' '}
              {list.data.length} catatan · total {format(total)}
            </p>
          </div>
        </div>
        <table>
          <caption className="sr-only">Daftar biaya operasional</caption>
          <thead>
            <tr>
              <th scope="col">TANGGAL</th>
              <th scope="col">KETERANGAN</th>
              <th scope="col">DICATAT OLEH</th>
              <th scope="col">NOMINAL</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody>
            {list.data.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {list.loading ? 'Memuat data...' : 'Belum ada pengeluaran pada periode ini'}
                </td>
              </tr>
            )}
            {list.data.map(x => (
              <tr key={x.id}>
                <td>{new Date(x.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td>
                  <b>{x.keterangan}</b>
                </td>
                <td>{x.dibuatOleh || '-'}</td>
                <td>
                  <b>{format(x.nominal || 0)}</b>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="edit-btn" title="Edit pengeluaran" onClick={() => mulaiEdit(x)}>
                      <Pencil size={15} />
                    </button>
                    <button className="hapus-btn" title="Hapus pengeluaran" onClick={() => hapus(x)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
