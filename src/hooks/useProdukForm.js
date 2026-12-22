// State & aksi form Data Barang (tambah/edit, kategori baru, peringatan duplikat).
// Penyimpanan tetap lewat stokService (nama field Firestore tidak berubah).
import { useCallback, useState } from 'react'
import { getCategoryMeta, useKategori, validasiKategori } from '../kategori'
import { simpanBarangBaru, simpanEditBarang, simpanKategoriBaru } from '../stokService'

const formKosong = minStandar => ({
  name: '',
  category: 'Makanan',
  buy: '',
  sell: '',
  stock: '',
  min: '',
  unit: 'pcs',
  barcode: '',
  ...(minStandar === '' || minStandar === undefined || minStandar === null ? {} : { min: String(minStandar) }),
})

export function useProdukForm({ products, setProducts, notify, minStandar = '' }) {
  const kategori = useKategori()
  const [show, setShow] = useState(false)
  const [edit, setEdit] = useState(null)
  const [duplikat, setDuplikat] = useState(null)
  const [kategoriBaru, setKategoriBaru] = useState('')
  const [form, setForm] = useState(() => formKosong(minStandar))

  const bukaTambah = useCallback(() => {
    setEdit(null)
    setDuplikat(null)
    setForm(formKosong(minStandar))
    setShow(true)
  }, [minStandar])

  // REV-002: modal edit terisi data lama; simpan menimpa dokumen barang/{kode} yang sama
  const bukaEdit = useCallback(p => {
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
  }, [])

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

  return {
    kategori,
    show,
    edit,
    form,
    setForm,
    duplikat,
    setDuplikat,
    kategoriBaru,
    setKategoriBaru,
    bukaTambah,
    bukaEdit,
    tutup,
    tambahKategori,
    kembarBarcode,
    kodeBaru,
    save,
  }
}
