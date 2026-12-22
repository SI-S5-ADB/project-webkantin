// Tab TOKO (khusus admin): info toko, struk, dan batas stok minimum standar.
import { useEffect, useState } from 'react'
import { simpanPengaturanToko } from '../../stokService'

const AWAL = { nama: '', alamat: '', telepon: '', strukFooter: '', tampilkanLogo: true, batasMinimalStandar: '' }

export default function TokoTab({ toko, notify }) {
  const [form, setForm] = useState(AWAL)
  const [galat, setGalat] = useState('')
  const [saving, setSaving] = useState(false)

  // Isi form dari dokumen pengaturan/toko begitu data termuat.
  useEffect(() => {
    const d = toko.data || {}
    setForm({
      nama: d.nama || '',
      alamat: d.alamat || '',
      telepon: d.telepon || '',
      strukFooter: d.strukFooter || '',
      tampilkanLogo: d.tampilkanLogo !== false,
      batasMinimalStandar: d.batasMinimalStandar === undefined || d.batasMinimalStandar === null
        ? ''
        : String(d.batasMinimalStandar),
    })
  }, [toko.data])

  const ubah = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const simpan = async e => {
    e.preventDefault()
    setGalat('')
    const nama = form.nama.trim()
    if (!nama) return setGalat('Nama toko wajib diisi')
    if (nama.length > 60) return setGalat('Nama toko maksimal 60 karakter')
    const telepon = form.telepon.trim()
    if (telepon && !/^[0-9+\-\s()]{5,20}$/.test(telepon)) {
      return setGalat('Nomor telepon hanya boleh angka, spasi, +, -, dan tanda kurung (5–20 karakter)')
    }
    const min = form.batasMinimalStandar === '' ? 0 : Number(form.batasMinimalStandar)
    if (!Number.isFinite(min) || min < 0 || min > 9999) {
      return setGalat('Batas stok minimum harus angka 0–9999')
    }
    if (!navigator.onLine) return setGalat('Tidak ada koneksi internet. Pengaturan belum disimpan.')

    setSaving(true)
    try {
      await simpanPengaturanToko({
        nama,
        alamat: form.alamat.trim(),
        telepon,
        strukFooter: form.strukFooter.trim(),
        tampilkanLogo: !!form.tampilkanLogo,
        batasMinimalStandar: min,
      })
      notify('Pengaturan toko tersimpan')
    } catch (err) {
      console.error('Gagal menyimpan pengaturan toko:', err)
      setGalat('Gagal menyimpan pengaturan: ' + err.message)
    }
    setSaving(false)
  }

  return (
    <form className="pengaturan-isi" onSubmit={simpan}>
      <section className="card form-card">
        <h3>Info toko</h3>
        <p className="pengaturan-note">Dipakai pada struk dan tampilan outlet.</p>
        <div className="form-grid">
          <label>
            Nama toko
            <input value={form.nama} maxLength={60} onChange={e => ubah('nama', e.target.value)} placeholder="Biber Food & Drink" />
          </label>
          <label>
            Telepon
            <input value={form.telepon} maxLength={20} onChange={e => ubah('telepon', e.target.value)} placeholder="0812…" />
          </label>
        </div>
        <label>
          Alamat
          <textarea rows={3} value={form.alamat} maxLength={200} onChange={e => ubah('alamat', e.target.value)} />
        </label>
      </section>

      <section className="card form-card">
        <h3>Struk</h3>
        <p className="pengaturan-note">Teks penutup dan logo pada struk transaksi.</p>
        <label>
          Teks footer struk
          <textarea
            rows={2}
            value={form.strukFooter}
            maxLength={120}
            onChange={e => ubah('strukFooter', e.target.value)}
            placeholder="Terima kasih telah berbelanja 🙏"
          />
        </label>
        <label className="pengaturan-cek">
          <input type="checkbox" checked={form.tampilkanLogo} onChange={e => ubah('tampilkanLogo', e.target.checked)} />
          Tampilkan logo di struk
        </label>
      </section>

      <section className="card form-card">
        <h3>Batas stok minimum</h3>
        <p className="pengaturan-note">Nilai awal untuk kolom "Batas minimum" saat menambah barang baru.</p>
        <label>
          Batas minimum standar
          <input
            type="number"
            min="0"
            max="9999"
            value={form.batasMinimalStandar}
            onChange={e => ubah('batasMinimalStandar', e.target.value)}
            placeholder="0"
          />
        </label>
      </section>

      {galat && <p className="pengaturan-galat">{galat}</p>}
      <button className="primary" type="submit" disabled={saving}>
        {saving ? 'Menyimpan...' : 'Simpan pengaturan toko'}
      </button>
    </form>
  )
}
