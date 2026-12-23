// Helper murni untuk Riwayat Transaksi (hanya baca, tanpa HPP, tanpa Firebase).
import { labelMetode } from './metode'

export const BATAS_RIWAYAT = 200

const pad = n => String(n).padStart(2, '0')

// Rentang waktu satu hari lokal: [00:00:00.000, 00:00:00.000 hari berikutnya).
// Dipakai dengan `>=` dan `<` pada field `waktu` (indeks tunggal Firestore).
export function rentangHari(kunci) {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(kunci || ''))
  if (!cocok) return null
  const y = Number(cocok[1])
  const m = Number(cocok[2]) - 1
  const d = Number(cocok[3])
  const mulai = new Date(y, m, d, 0, 0, 0, 0)
  if (mulai.getFullYear() !== y || mulai.getMonth() !== m || mulai.getDate() !== d) return null
  const akhir = new Date(y, m, d + 1, 0, 0, 0, 0)
  return { mulai, akhir }
}

// Geser tanggal 'YYYY-MM-DD' sebanyak `selisih` hari.
export function geserTanggal(kunci, selisih) {
  const r = rentangHari(kunci)
  if (!r) return ''
  const d = new Date(r.mulai.getFullYear(), r.mulai.getMonth(), r.mulai.getDate() + selisih)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Normalisasi dokumen transaksi tanpa menyertakan hargaModal/HPP.
export function bersihkanTransaksi(id, data = {}) {
  const waktu = data?.waktu?.toDate
    ? data.waktu.toDate()
    : data?.waktu instanceof Date
      ? data.waktu
      : null
  const items = Array.isArray(data?.items)
    ? data.items.map(i => ({
        kode: i?.kode || i?.id || '',
        nama: i?.nama || i?.name || '',
        qty: Number(i?.qty) || 0,
        hargaJual: Number(i?.hargaJual ?? i?.sell ?? 0) || 0,
      }))
    : []
  return {
    id: String(id || ''),
    waktu,
    kasir: data?.kasir || '',
    metode: data?.metode || 'tunai',
    total: Number(data?.total) || 0,
    bayar: Number(data?.bayar) || 0,
    kembalian: Number(data?.kembalian) || 0,
    items,
  }
}

// Ringkasan cepat untuk satu hari: jumlah transaksi, omzet, total item (tanpa HPP).
export function hitungRingkasanRiwayat(daftar = []) {
  return daftar.reduce(
    (a, t) => ({
      jumlah: a.jumlah + 1,
      omzet: a.omzet + (Number(t.total) || 0),
      item: a.item + (t.items || []).reduce((s, i) => s + (Number(i.qty) || 0), 0),
    }),
    { jumlah: 0, omzet: 0, item: 0 }
  )
}

// Pencarian sisi klien (kode transaksi, kasir, metode, atau nama item).
export function saringRiwayat(daftar = [], cari = '') {
  const q = String(cari || '').trim().toLowerCase()
  if (!q) return daftar
  const qKode = q.startsWith('#') ? q.slice(1) : q
  return daftar.filter(t => {
    const id = String(t.id || '').toLowerCase()
    const kasir = String(t.kasir || '').toLowerCase()
    const metode = labelMetode(t.metode).toLowerCase()
    const itemCocok = (t.items || []).some(i => String(i.nama || '').toLowerCase().includes(q))
    return id.includes(qKode) || kasir.includes(q) || metode.includes(q) || itemCocok
  })
}

export const formatJam = d =>
  d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '-'

export function ringkasItem(items = []) {
  if (!items.length) return '-'
  const pertama = items[0]?.nama || '-'
  return items.length > 1 ? `${pertama} +${items.length - 1} lain` : pertama
}
