import { lazy, Suspense, useState } from 'react'
import { getCategoryMeta, useKategori, validasiKategori } from '../kategori'
import { simpanBarangBaru, simpanEditBarang, simpanKategoriBaru } from '../stokService'
import { format, Foto, Modal } from '../ui'
import {
  Search,
  Plus,
  Pencil,
  ScanLine,
} from 'lucide-react'

// Kamera (dan pustaka pemindainya) baru dimuat saat tombol scan diklik.
const ScanKamera = lazy(() => import('../ScanKamera'))

export default function Products({ products, setProducts, notify }) {
  const kategori = useKategori()
  const [query, setQuery] = useState('')
  const [show, setShow] = useState(false)
  const [edit, setEdit] = useState(null)
  const [duplikat, setDuplikat] = useState(null)
  const [kategoriBaru, setKategoriBaru] = useState('')
  const [scan, setScan] = useState(false)
  const [form, setForm] = useState({
    name: '',
    category: 'Makanan',
    buy: '',
    sell: '',
    stock: '',
    min: '',
    unit: 'pcs',
    barcode: '',
  })

  const bukaTambah = () => {
    setEdit(null)
    setDuplikat(null)
    setForm({ name: '', category: 'Makanan', buy: '', sell: '', stock: '', min: '', unit: 'pcs', barcode: '' })
    setShow(true)
  }

  // REV-002: modal edit terisi data lama; simpan menimpa dokumen barang/{kode} yang sama
  const bukaEdit = p => {
    setEdit(p)
    setDuplikat(null)
    setForm({
      name: p.name || p.nama || '',
      category: p.category || p.kategori || 'Lainnya',
      buy: String(p.buy ?? p.hargaModal ?? 0),
      sell: String(p.sell ?? p.hargaJual ?? 0),
      stock: String(p.stock ?? p.stok ?? 0),
      min: String(p.min ?? p.batasMinimal ?? 0),
      unit: p.unit || 'pcs',
      barcode: p.barcode || '',
    })
    setShow(true)
  }

  const tutup = () => {
    setShow(false)
    setEdit(null)
    setDuplikat(null)
    setKategoriBaru('')
  }

  // REV-006: pengguna mengetik kategori sendiri, disimpan untuk semua perangkat
  const tambahKategori = async () => {
    const nama = kategoriBaru.trim()
    const pesan = validasiKategori(nama, kategori.daftar)
    if (pesan) return notify(pesan)
    try {
      await simpanKategoriBaru(nama)
    } catch (err) {
      console.error('Gagal menambah kategori:', err)
      return notify('Gagal menambah kategori: ' + err.message)
    }
    kategori.tambahLokal(nama)
    setForm(f => ({ ...f, category: nama }))
    setKategoriBaru('')
    notify(`Kategori ${nama} ditambahkan`)
  }

  // Barcode yang sudah dipakai barang lain: tampilkan peringatan di form.
  const kodeBaru = form.barcode.trim()
  const kembarBarcode =
    kodeBaru && products.find(p => (p.barcode || '').trim() === kodeBaru && (!edit || p.id !== edit.id))

  const save = async () => {
    const nama = form.name.trim()
    if (!nama || !form.sell) return notify('Nama dan harga jual wajib diisi')

    if (!edit) {
      // Peringatkan bila nama sudah ada (tanpa membedakan huruf besar-kecil)
      const kembar = products.find(p => (p.name || p.nama || '').trim().toLowerCase() === nama.toLowerCase())
      if (kembar) return setDuplikat(kembar)
    }

    const data = {
      nama,
      kategori: form.category,
      hargaModal: +form.buy || 0,
      hargaJual: +form.sell || 0,
      batasMinimal: +form.min || 0,
      unit: form.unit || 'pcs',
      barcode: form.barcode.trim(),
    }
    try {
      if (edit) {
        await simpanEditBarang(edit.id, data)
        setProducts(ps =>
          ps.map(p =>
            p.id === edit.id
              ? {
                  ...p,
                  ...data,
                  name: nama,
                  category: data.kategori,
                  buy: data.hargaModal,
                  sell: data.hargaJual,
                  min: data.batasMinimal,
                }
              : p
          )
        )
        notify('Perubahan barang berhasil disimpan')
      } else {
        const kode = 'SKU-' + Date.now()
        const meta = getCategoryMeta(data.kategori)
        await simpanBarangBaru({ kode, ...data, stok: +form.stock || 0 })
        setProducts(ps => [
          {
            ...data,
            id: kode,
            kode,
            name: nama,
            category: data.kategori,
            buy: data.hargaModal,
            sell: data.hargaJual,
            stock: +form.stock || 0,
            min: data.batasMinimal,
            color: meta.color,
            icon: meta.icon,
          },
          ...ps,
        ])
        notify('Barang baru berhasil ditambahkan')
      }
    } catch (err) {
      console.error('Gagal menyimpan barang:', err)
      return notify('Gagal menyimpan barang: ' + err.message)
    }
    tutup()
  }

  return (
    <section className="content">
      <div className="page-actions">
        <div className="search wide">
          <Search size={19} />
          <input placeholder="Cari nama atau kode barang" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <button className="primary" onClick={bukaTambah}>
          <Plus size={18} /> Tambah barang
        </button>
      </div>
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
      {scan && (
        <Suspense fallback={<div className="scan-loading">Menyiapkan kamera...</div>}>
          <ScanKamera
            judul="Scan barcode barang"
            tutupSetelah
            close={() => setScan(false)}
            onKode={kode => {
              setForm(f => ({ ...f, barcode: kode }))
              return true
            }}
          />
        </Suspense>
      )}
      {show && (
        <Modal title={edit ? 'Edit data barang' : 'Tambah data barang'} close={tutup}>
          <div className="form-grid">
            {[
              ['name', 'Nama barang'],
              ['buy', 'Harga beli'],
              ['sell', 'Harga jual'],
              ...(edit ? [] : [['stock', 'Stok awal']]),
              ['min', 'Batas minimum'],
              ['unit', 'Satuan'],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type={['buy', 'sell', 'stock', 'min'].includes(key) ? 'number' : 'text'}
                  value={form[key]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                />
              </label>
            ))}
            <label className="barcode-field">
              Barcode (opsional)
              <div className="barcode-row">
                <input
                  type="text"
                  value={form.barcode}
                  onChange={e => setForm({ ...form, barcode: e.target.value })}
                  placeholder="Ketik atau scan"
                />
                <button
                  type="button"
                  className="ghost"
                  title="Scan barcode dengan kamera"
                  onClick={() => setScan(true)}
                >
                  <ScanLine size={15} /> Scan
                </button>
              </div>
              {kembarBarcode && (
                <span className="barcode-warning">
                  Barcode {kodeBaru} sudah dipakai <b>{kembarBarcode.name || kembarBarcode.nama}</b>.
                </span>
              )}
            </label>
            <label>
              Jenis barang
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {kategori.daftar.map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="kategori-baru">
            <input
              placeholder="Kategori baru (mis. Frozen Food)"
              value={kategoriBaru}
              onChange={e => setKategoriBaru(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), tambahKategori())}
            />
            <button type="button" className="ghost" onClick={tambahKategori}>
              Tambah kategori
            </button>
          </div>
          {duplikat && (
            <div className="peringatan">
              <p>
                Barang <b>{duplikat.name || duplikat.nama}</b> sudah ada. Menambah barang baru akan membuat data
                duplikat.
              </p>
              <div>
                <button type="button" className="ghost" onClick={() => bukaEdit(duplikat)}>
                  Edit yang ada
                </button>
                <button type="button" className="ghost" onClick={() => setDuplikat(null)}>
                  Ubah nama
                </button>
              </div>
            </div>
          )}
          {edit && (
            <p className="modal-note">
              Stok tidak diubah dari form ini. Gunakan Barang Masuk atau Stok Opname bila stok berubah.
            </p>
          )}
          <button className="primary save" onClick={save}>
            {edit ? 'Simpan perubahan' : 'Simpan barang'}
          </button>
        </Modal>
      )}
    </section>
  )
}
