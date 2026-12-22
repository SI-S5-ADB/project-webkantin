// Halaman Data Barang: pencarian + tombol tambah, tabel, form modal, dan scan kamera.
import { lazy, Suspense, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import ProductTable from '../components/ProductTable'
import ProductForm from '../components/ProductForm'
import { useProdukForm } from '../hooks/useProdukForm'
import { useToko } from '../hooks/usePengaturan'

// Kamera (dan pustaka pemindainya) baru dimuat saat tombol scan diklik.
const ScanKamera = lazy(() => import('../ScanKamera'))

export default function Products({ products, setProducts, notify }) {
  const [query, setQuery] = useState('')
  const [scan, setScan] = useState(false)
  const toko = useToko()
  const minStandar = toko.data.batasMinimalStandar ?? ''
  const f = useProdukForm({ products, setProducts, notify, minStandar })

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
      <ProductTable products={products} query={query} bukaEdit={f.bukaEdit} />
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
