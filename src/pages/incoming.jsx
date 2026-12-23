import { useState } from 'react'
import { formatWaktu } from '../laporan'
import { simpanBarangMasuk, tandaiBarangMasukDiproses } from '../stokService'
import { format } from '../ui'
import {
  PackagePlus,
} from 'lucide-react'

export default function Incoming({ products, setProducts, notify, masuk }) {
  const [selected, setSelected] = useState(products[0]?.id || '')
  const [qty, setQty] = useState(12)
  const [hargaBeli, setHargaBeli] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const p = products.find(x => x.id === selected || x.id === +selected) || products[0] || {}

  const namaBarang = kode => products.find(x => x.id === kode)?.name || kode

  const tandai = async ids => {
    if (!ids.length) return
    setSibuk(true)
    try {
      await tandaiBarangMasukDiproses(ids)
    } catch (err) {
      setSibuk(false)
      console.error('Gagal menandai barang masuk:', err)
      return notify('Gagal menandai barang masuk: ' + err.message)
    }
    setSibuk(false)
    masuk.muatUlang()
    notify(`${ids.length} barang masuk ditandai sudah diproses`)
  }

  const save = async () => {
    if (!p.id) return notify('Pilih barang terlebih dahulu')
    if (!(Number(qty) > 0)) return notify('Jumlah masuk harus lebih dari 0')
    try {
      const harga = hargaBeli === '' ? p.buy ?? p.hargaModal ?? 0 : Number(hargaBeli)
      await simpanBarangMasuk(p.id, Number(qty), harga)
    } catch (err) {
      console.error('Gagal menyimpan barang masuk:', err)
      return notify('Gagal menyimpan barang masuk: ' + err.message)
    }
    setProducts(ps =>
      ps.map(x =>
        x.id === p.id
          ? {
              ...x,
              stock: (x.stock ?? x.stok ?? 0) + Number(qty),
              stok: (x.stok ?? x.stock ?? 0) + Number(qty),
            }
          : x
      )
    )
    notify(`${qty} ${p.unit || 'pcs'} ${p.name || p.nama} ditambahkan ke stok`)
  }

  return (
    <section className="content narrow">
      <div className="feature-title">
        <div className="feature-icon green">
          <PackagePlus />
        </div>
        <div>
          <h2>Catat barang masuk</h2>
          <p>Stok akan bertambah otomatis setelah disimpan.</p>
        </div>
      </div>
      <div className="card form-card">
        <label>
          Barang
          <select value={selected || p.id || ''} onChange={e => {
              setSelected(e.target.value)
              setHargaBeli('')
            }}>
            {products.map(x => (
              <option value={x.id} key={x.id}>
                {x.name || x.nama} — stok {x.stock ?? x.stok ?? 0} {x.unit || 'pcs'}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Jumlah masuk
            <input type="number" value={qty} onChange={e => setQty(e.target.value)} />
          </label>
          <label>
            Harga beli per unit
            <input
              type="number"
              value={hargaBeli === '' ? p.buy ?? p.hargaModal ?? 0 : hargaBeli}
              onChange={e => setHargaBeli(e.target.value)}
            />
          </label>
          <label>
            Supplier / sumber
            <input placeholder="Contoh: Pasar Antapani" />
          </label>
          <label>
            Tanggal penerimaan
            <input type="date" defaultValue="2026-11-05" />
          </label>
        </div>
        <label>
          Catatan
          <input placeholder="Nomor nota atau keterangan lain" />
        </label>
        <button className="primary save" onClick={save}>
          <PackagePlus size={18} /> Simpan barang masuk
        </button>
      </div>
      <div className="card table-card" style={{ marginTop: 18 }}>
        <div className="card-head">
          <div>
            <h3>Menunggu diproses</h3>
            <p>
              {masuk.loading
                ? 'Memuat data...'
                : masuk.data.length === 0
                  ? 'Semua barang masuk sudah diproses'
                  : `${masuk.data.length} barang masuk belum ditandai diproses`}
            </p>
          </div>
          {masuk.data.length > 0 && (
            <button className="ghost" disabled={sibuk} onClick={() => tandai(masuk.data.map(x => x.id))}>
              Tandai semua
            </button>
          )}
        </div>
        {masuk.error && <p style={{ color: 'var(--peringatan)', padding: '0 14px' }}>Gagal memuat: {masuk.error}</p>}
        <table>
          <caption className="sr-only">Riwayat barang masuk</caption>
          <thead>
            <tr>
              <th scope="col">WAKTU</th>
              <th scope="col">BARANG</th>
              <th scope="col">JUMLAH</th>
              <th scope="col">HARGA BELI</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody>
            {masuk.data.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--muted)' }}>
                  Belum ada barang masuk yang menunggu diproses
                </td>
              </tr>
            )}
            {masuk.data.map(x => (
              <tr key={x.id}>
                <td>{formatWaktu(x.waktu?.toDate ? x.waktu.toDate() : null)}</td>
                <td>
                  <b>{namaBarang(x.kode)}</b>
                </td>
                <td>
                  +{x.qty} {products.find(p2 => p2.id === x.kode)?.unit || 'pcs'}
                </td>
                <td>{format(x.hargaBeli || 0)}</td>
                <td>
                  <button className="ghost" disabled={sibuk} onClick={() => tandai([x.id])}>
                    Tandai diproses
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
