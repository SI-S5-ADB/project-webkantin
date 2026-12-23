import { useState } from 'react'
import { simpanOpname } from '../stokService'
import { Foto } from '../ui'
import {
  ClipboardCheck,
  Check,
} from 'lucide-react'

export default function Opname({ products, setProducts, notify }) {
  const [physical, setPhysical] = useState({})
  const save = async () => {
    const daftar = products
      .filter(p => physical[p.id] !== undefined && physical[p.id] !== '')
      .map(p => ({
        kode: p.id,
        stokSistem: p.stock ?? p.stok ?? 0,
        stokFisik: Number(physical[p.id]),
      }))
    if (!daftar.length) return notify('Isi stok fisik minimal satu barang')
    try {
      await simpanOpname(daftar)
    } catch (err) {
      console.error('Gagal menyimpan opname:', err)
      return notify('Gagal menyimpan opname: ' + err.message)
    }
    setProducts(ps =>
      ps.map(x => {
        if (physical[x.id] === undefined || physical[x.id] === '') return x
        const val = Number(physical[x.id])
        return { ...x, stock: val, stok: val }
      })
    )
    notify('Stok opname berhasil disimpan')
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <ClipboardCheck />
        </div>
        <div>
          <h2>Stok opname</h2>
          <p>Masukkan jumlah fisik untuk mencocokkan stok di sistem.</p>
        </div>
        <button className="primary right" onClick={save}>
          <Check size={18} /> Selesaikan opname
        </button>
      </div>
      <div className="card table-card">
        <table>
          <caption className="sr-only">Daftar stok opname: stok sistem, stok fisik, dan selisih</caption>
          <thead>
            <tr>
              <th scope="col">BARANG</th>
              <th scope="col">STOK SISTEM</th>
              <th scope="col">STOK FISIK</th>
              <th scope="col">SELISIH</th>
              <th scope="col">KETERANGAN</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => {
              const stock = p.stock ?? p.stok ?? 0
              const actual = physical[p.id]
              const diff = actual === undefined ? null : Number(actual) - stock
              return (
                <tr key={p.id}>
                  <td>
                    <div className="table-prod">
                      <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                        <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
                      </div>
                      <b>{p.name || p.nama}</b>
                    </div>
                  </td>
                  <td>
                    <b>
                      {stock} {p.unit || 'pcs'}
                    </b>
                  </td>
                  <td>
                    <input
                      className="stock-input"
                      type="number"
                      placeholder={stock}
                      value={actual ?? ''}
                      onChange={e => setPhysical({ ...physical, [p.id]: e.target.value })}
                    />
                  </td>
                  <td className={diff < 0 ? 'negative' : diff > 0 ? 'positive' : ''}>
                    {diff === null ? '—' : diff > 0 ? `+${diff}` : diff} {diff !== null && (p.unit || 'pcs')}
                  </td>
                  <td>{diff === null ? 'Belum dihitung' : diff === 0 ? 'Sesuai' : 'Perlu penyesuaian'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
