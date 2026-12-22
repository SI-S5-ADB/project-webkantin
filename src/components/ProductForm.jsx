// Modal tambah/edit barang: field dasar, barcode + scan, kategori baru,
// peringatan duplikat nama.
import { Modal } from '../ui'
import BarcodeField from './BarcodeField'

export default function ProductForm({
  edit,
  form,
  setForm,
  kategori,
  kategoriBaru,
  setKategoriBaru,
  tambahKategori,
  duplikat,
  setDuplikat,
  kembarBarcode,
  kodeBaru,
  save,
  tutup,
  bukaEdit,
  bukaScan,
}) {
  return (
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
        <BarcodeField
          value={form.barcode}
          onChange={e => setForm({ ...form, barcode: e.target.value })}
          onScan={bukaScan}
          kodeBaru={kodeBaru}
          kembarBarcode={kembarBarcode}
        />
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
  )
}
