// Halaman Data Barang: pencarian + filter status, tombol tambah, tabel, form
// modal, dan scan kamera. Barang tidak pernah dihapus — hanya dinonaktifkan.
import { lazy, Suspense, useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import ProductTable from '../components/ProductTable'
import ProductForm from '../components/ProductForm'
import { useProdukForm } from '../hooks/useProdukForm'
import { useToko } from '../hooks/usePengaturan'
import { setBarangAktif } from '../stokService'
import { barangAktif } from '../barang'

// Kamera (dan pustaka pemindainya) baru dimuat saat tombol scan diklik.
const ScanKamera = lazy(() => import('../ScanKamera'))

const FILTER = [
  { id: 'semua', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'nonaktif', label: 'Nonaktif' },
]

export default function Products({ products, setProducts, notify }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('semua')
  const [scan, setScan] = useState(false)
  const toko = useToko()
  const minStandar = toko.data.batasMinimalStandar ?? ''
  const f = useProdukForm({ products, setProducts, notify, minStandar })

  const jumlah = useMemo(() => {
    const nonaktif = products.filter(p => !barangAktif(p)).length
    return { semua: products.length, aktif: products.length - nonaktif, nonaktif }
  }, [products])

  // Konfirmasi sebelum menonaktifkan: barang hilang dari Kasir, tapi datanya tetap.
  const gantiAktif = async p => {
    const jadiAktif = p.aktif === false
    const nama = p.name || p.nama || p.id
    const pesan = jadiAktif
      ? `Aktifkan "${nama}"? Barang akan muncul lagi di Kasir dan scan barcode.`
      : `Nonaktifkan "${nama}"? Barang tidak akan muncul di Kasir dan scan barcode. Transaksi lama tetap utuh dan barang tidak dihapus.`
    if (!window.confirm(pesan)) return
    try {
      await setBarangAktif(p.id, jadiAktif)
      notify(jadiAktif ? `"${nama}" diaktifkan` : `"${nama}" dinonaktifkan`)
    } catch (err) {
      console.error('Gagal mengubah status barang:', err)
      notify('Gagal mengubah status: ' + err.message)
    }
  }

  return (
    <section className="content">
      <div className="page-actions">
        <div className="search wide">
          <Search size={19} />
          <input placeholder="Cari nama atau kode barang" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <button className="primary" onClick={f.bukaTambah}>
          <Plus size={18} /> Tambah barang
        </button>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter status barang">
        {FILTER.map(x => (
          <button
            key={x.id}
            type="button"
            className={filter === x.id ? 'ghost terpilih' : 'ghost'}
            aria-pressed={filter === x.id}
            onClick={() => setFilter(x.id)}
          >
            {x.label} <span className="filter-jumlah">{jumlah[x.id]}</span>
          </button>
        ))}
      </div>

      <ProductTable
        products={products}
        query={query}
        filter={filter}
        bukaEdit={f.bukaEdit}
        gantiAktif={gantiAktif}
      />
      {scan && (
        <Suspense fallback={<div className="scan-loading">Menyiapkan kamera...</div>}>
          <ScanKamera
            judul="Scan barcode barang"
            tutupSetelah
            close={() => setScan(false)}
            onKode={kode => {
              f.setForm(fo => ({ ...fo, barcode: kode }))
              return true
            }}
          />
        </Suspense>
      )}
      {f.show && (
        <ProductForm
          edit={f.edit}
          form={f.form}
          setForm={f.setForm}
          kategori={f.kategori}
          kategoriBaru={f.kategoriBaru}
          setKategoriBaru={f.setKategoriBaru}
          tambahKategori={f.tambahKategori}
          duplikat={f.duplikat}
          setDuplikat={f.setDuplikat}
          kembarBarcode={f.kembarBarcode}
          kodeBaru={f.kodeBaru}
          save={f.save}
          tutup={f.tutup}
          bukaEdit={f.bukaEdit}
          bukaScan={() => setScan(true)}
        />
      )}
    </section>
  )
}
