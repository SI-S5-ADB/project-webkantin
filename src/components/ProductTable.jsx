// Tabel daftar barang. Baris dibungkus memo dan dirender bertahap (24 pertama)
// supaya 136 baris tidak dibuat sekaligus; pencarian tetap memakai seluruh data.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import { format, Foto } from '../ui'

const AWAL = 24
const TAMBAH = 24

const BarisBarang = memo(function BarisBarang({ produk, onEdit }) {
  const p = produk
  const stock = p.stock ?? p.stok ?? 0
  const min = p.min ?? p.batasMinimal ?? 0
  return (
    <tr className="row-click" onClick={() => onEdit(p)}>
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
            onEdit(p)
          }}
        >
          <Pencil size={15} />
        </button>
      </td>
    </tr>
  )
})

export default function ProductTable({ products, query, bukaEdit }) {
  const [batas, setBatas] = useState(AWAL)
  const ujung = useRef(null)

  // Pencarian mencakup seluruh data; pemotongan hanya untuk render.
  const hasil = useMemo(
    () => products.filter(p => (p.name || p.nama || '').toLowerCase().includes(query.toLowerCase())),
    [products, query]
  )
  const tampil = useMemo(() => hasil.slice(0, batas), [hasil, batas])
  const adaLagi = hasil.length > tampil.length

  useEffect(() => {
    setBatas(AWAL)
  }, [query])

  // Muat lagi otomatis saat ujung daftar terlihat.
  useEffect(() => {
    if (!adaLagi || !ujung.current) return
    const io = new IntersectionObserver(
      es => {
        if (es[0].isIntersecting) setBatas(b => b + TAMBAH)
      },
      { rootMargin: '240px' }
    )
    io.observe(ujung.current)
    return () => io.disconnect()
  }, [adaLagi, tampil.length])

  return (
    <div className="card table-card">
      <table>
          <caption className="sr-only">Daftar barang beserta stok dan harga</caption>
        <thead>
          <tr>
            <th scope="col">BARANG</th>
            <th scope="col">KATEGORI</th>
            <th scope="col">HARGA MODAL</th>
            <th scope="col">HARGA JUAL</th>
            <th scope="col">STOK</th>
            <th scope="col">STATUS</th>
            <th scope="col"></th>
          </tr>
        </thead>
        <tbody>
          {tampil.map(p => (
            <BarisBarang key={p.id} produk={p} onEdit={bukaEdit} />
          ))}
        </tbody>
      </table>
      <div className="daftar-lagi" ref={ujung}>
        {adaLagi && (
          <button type="button" className="ghost" onClick={() => setBatas(b => b + TAMBAH)}>
            Muat lebih banyak ({hasil.length - tampil.length} lagi)
          </button>
        )}
      </div>
    </div>
  )
}
