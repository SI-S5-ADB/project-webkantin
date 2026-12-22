// Tabel daftar barang (klik baris = edit).
import { Pencil } from 'lucide-react'
import { format, Foto } from '../ui'

export default function ProductTable({ products, query, bukaEdit }) {
  return (
    <div className="card table-card">
      <table>
        <thead>
          <tr>
            <th>BARANG</th>
            <th>KATEGORI</th>
            <th>HARGA MODAL</th>
            <th>HARGA JUAL</th>
            <th>STOK</th>
            <th>STATUS</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products
            .filter(p => (p.name || p.nama || '').toLowerCase().includes(query.toLowerCase()))
            .map(p => {
              const stock = p.stock ?? p.stok ?? 0
              const min = p.min ?? p.batasMinimal ?? 0
              return (
                <tr key={p.id} className="row-click" onClick={() => bukaEdit(p)}>
                  <td>
                    <div className="table-prod">
                      <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                        <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
                      </div>
                      <div>
                        <b>{p.name || p.nama}</b>
                        <span>
                          {p.kode || p.id} · {p.unit || 'pcs'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="tag">{p.category || p.kategori}</span>
                  </td>
                  <td>{format(p.buy ?? p.hargaModal ?? 0)}</td>
                  <td>
                    <b>{format(p.sell ?? p.hargaJual ?? 0)}</b>
                  </td>
                  <td>
                    <b>{stock}</b> / min {min}
                  </td>
                  <td>
                    <span className={stock <= min ? 'status low' : 'status'}>
                      {stock <= min ? 'Menipis' : 'Tersedia'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="edit-btn"
                      title="Edit barang"
                      onClick={e => {
                        e.stopPropagation()
                        bukaEdit(p)
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </div>
  )
}
