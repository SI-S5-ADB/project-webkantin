// Kartu barang di katalog Kasir. Dibungkus memo supaya mengetik di pencarian
// (atau perubahan keranjang) tidak merender ulang semua kartu: `produk` stabil
// dari state produk dan `onPilih` stabil lewat useCallback di halaman.
import { memo } from 'react'
import { Foto, format } from '../ui'

function KartuBarang({ produk, onPilih }) {
  const p = produk
  return (
    <button className="product" onClick={() => onPilih(p)}>
      <div className="product-img" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
        <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
        <span>
          {p.stock ?? p.stok ?? 0} {p.unit || 'pcs'}
        </span>
      </div>
      <b>{p.name || p.nama}</b>
      <small>{p.category || p.kategori}</small>
      <strong>{format(p.sell ?? p.hargaJual ?? 0)}</strong>
    </button>
  )
}

export default memo(KartuBarang)
