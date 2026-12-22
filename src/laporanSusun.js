// Menyusun isi laporan keuangan (PDF/Excel) dari data Firestore yang sudah ada:
// ringkasanHarian (angka periode), transaksi (rincian), pengeluaran (biaya),
// dan pengaturan/toko (identitas outlet).
// Fungsi susun* murni (tanpa Firestore) supaya bisa diuji terpisah.

import { collection, getDocs, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { db } from './db'
import { kunciTanggal } from './laporan'
import { format } from './ui'
import { labelMetode } from './metode'

export { labelMetode }

// Data per periode diambil saat tombol unduh ditekan (bukan saat halaman dibuka),
// supaya periode Tahunan tidak membaca ribuan transaksi hanya untuk melihat grafik.
export async function ambilDataPeriode(dari) {
  if (!db) throw new Error('Firebase belum terkonfigurasi')
  const [trx, biaya] = await Promise.all([
    getDocs(
      query(
        collection(db, 'transaksi'),
        where('waktu', '>=', Timestamp.fromDate(dari)),
        orderBy('waktu', 'asc')
      )
    ),
    getDocs(
      query(
        collection(db, 'pengeluaran'),
        where('tanggal', '>=', kunciTanggal(dari)),
        orderBy('tanggal', 'asc')
      )
    ),
  ])
  return {
    transaksi: trx.docs.map(d => {
      const x = d.data()
      return { id: d.id, ...x, waktu: x.waktu?.toDate ? x.waktu.toDate() : null }
    }),
    pengeluaran: biaya.docs.map(d => ({ id: d.id, ...d.data() })),
  }
}

// Ringkasan cadangan dari dokumen transaksi. Dipakai kalau dokumen
// ringkasanHarian untuk periode itu tidak ada/kosong (data lama sebelum rekap
// harian dibuat), supaya laporan harian tidak tampil Rp 0 padahal ada transaksi.
export function ringkasanDariTransaksi(transaksi, operasional = 0) {
  const hasil = transaksi.reduce(
    (a, t) => {
      const items = Array.isArray(t.items) ? t.items : []
      a.omzet += Number(t.total) || 0
      a.hpp += items.reduce((s, i) => s + (Number(i.hargaModal) || 0) * (Number(i.qty) || 0), 0)
      a.item += items.reduce((s, i) => s + (Number(i.qty) || 0), 0)
      a.transaksi += 1
      return a
    },
    { omzet: 0, hpp: 0, item: 0, transaksi: 0 }
  )
  return { ...hasil, operasional }
}

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

// 22 Desember 2026
export const tanggalPanjang = d =>
  `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`

const tanggalPendek = d => `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`

const jam = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

// Waktu transaksi: "10:15" kalau harian (tanggal sudah ada di header), selain itu "16 Des 10:15"
const waktuBaris = (d, harian) =>
  d ? (harian ? jam(d) : `${tanggalPendek(d)} ${jam(d)}`) : '-'

export const JUDUL_PERIODE = {
  harian: 'Laporan Keuangan Harian',
  mingguan: 'Laporan Keuangan Mingguan',
  bulanan: 'Laporan Keuangan Bulanan',
  tahunan: 'Laporan Keuangan Tahunan',
}

const LABEL_JENIS = { harian: 'Harian', mingguan: 'Mingguan', bulanan: 'Bulanan', tahunan: 'Tahunan' }

const angka = n => new Intl.NumberFormat('id-ID').format(Math.round(n || 0))
const rp = n => format(Math.round(n || 0))
const pers = (a, b) => (b > 0 ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '0%')

const slug = teks =>
  String(teks || 'outlet')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'outlet'

const namaKasir = (transaksi, pengguna) => {
  const peta = new Map(
    (pengguna || []).map(u => [String(u.email || '').toLowerCase(), u.nama || u.email || ''])
  )
  const email = String(transaksi.kasir || '').trim()
  if (!email) return '-'
  const nama = peta.get(email.toLowerCase())
  if (nama) return nama
  // Email yang akunnya sudah dihapus: tampilkan bagian depan email saja.
  return email.split('@')[0]
}

// items bisa kosong pada transaksi lama -> pakai field `item` kalau ada
const jumlahItem = t =>
  Array.isArray(t.items) && t.items.length
    ? t.items.reduce((s, i) => s + (Number(i.qty) || 0), 0)
    : Number(t.item) || 0

export function susunLaporan({
  jenis = 'harian',
  dari,
  sampai = new Date(),
  ringkasan = [],
  transaksi = [],
  pengeluaran = [],
  toko = {},
  pengguna = [],
  pencetak = {},
  sekarang = new Date(),
}) {
  const harian = jenis === 'harian'
  const total = ringkasan.reduce(
    (a, d) => ({
      omzet: a.omzet + (d.omzet || 0),
      hpp: a.hpp + (d.hpp || 0),
      operasional: a.operasional + (d.operasional || 0),
      transaksi: a.transaksi + (d.transaksi || 0),
      item: a.item + (d.item || 0),
    }),
    { omzet: 0, hpp: 0, operasional: 0, transaksi: 0, item: 0 }
  )

  const diskon = transaksi.reduce((s, t) => s + (Number(t.diskon) || 0), 0)
  const omzet = total.omzet
  const bersihPenjualan = omzet - diskon
  const labaKotor = bersihPenjualan - total.hpp
  const operasional = total.operasional
  const labaBersih = labaKotor - operasional
  const status = labaBersih > 0 ? 'UNTUNG' : labaBersih < 0 ? 'RUGI' : 'IMPAS'

  // A. Ringkasan keuangan. `potongan` = komponen pengurang (ditampilkan dengan
  // tanda minus), `nada` = warna nominal laba bersih sesuai status.
  const keuangan = [
    { label: 'Total transaksi', nilai: `${angka(total.transaksi)} transaksi`, angka: total.transaksi },
    { label: 'Total item terjual', nilai: `${angka(total.item)} item`, angka: total.item },
    { label: 'Penjualan kotor (omzet)', nilai: rp(omzet), angka: omzet },
    { label: 'Diskon transaksi', nilai: rp(diskon), angka: diskon },
    { label: 'Penjualan bersih', nilai: rp(bersihPenjualan), angka: bersihPenjualan },
    {
      label: 'Modal barang (HPP)',
      nilai: rp(total.hpp),
      angka: total.hpp,
      potongan: true,
      catatan: `${pers(total.hpp, omzet)} dari omzet`,
    },
    {
      label: 'Laba kotor',
      nilai: rp(labaKotor),
      angka: labaKotor,
      catatan: `margin ${pers(labaKotor, bersihPenjualan)}`,
    },
    { label: 'Biaya operasional', nilai: rp(operasional), angka: operasional, potongan: true },
    {
      label: 'Laba bersih',
      nilai: rp(labaBersih),
      angka: labaBersih,
      tebal: true,
      nada: labaBersih > 0 ? 'untung' : labaBersih < 0 ? 'rugi' : 'impas',
    },
  ]

  // B. Metode pembayaran
  const petaMetode = new Map()
  for (const t of transaksi) {
    const kunci = labelMetode(t.metode)
    const isi = petaMetode.get(kunci) || { metode: kunci, jumlah: 0, total: 0 }
    isi.jumlah += 1
    isi.total += Number(t.total) || 0
    petaMetode.set(kunci, isi)
  }
  const metode = [...petaMetode.values()].sort((a, b) => b.total - a.total)
  // Transaksi lama tanpa metode tetap dihitung sebagai tunai, jadi selisih
  // dengan ringkasan harian biasanya berarti data transaksi terhapus manual.
  const totalMetode = metode.reduce((s, m) => s + m.total, 0)

  // C. Biaya operasional
  const biaya = pengeluaran
    .slice()
    .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)))
    .map((d, i) => ({
      no: i + 1,
      waktu: d.waktu?.toDate ? `${tanggalPendek(d.waktu.toDate())} ${jam(d.waktu.toDate())}` : d.tanggal || '-',
      keterangan: d.keterangan || '-',
      nominal: Number(d.nominal) || 0,
    }))

  // D. Rincian transaksi (seluruh periode, bukan 20 terakhir)
  const daftar = transaksi.map((t, i) => ({
    no: i + 1,
    kode: '#' + String(t.id).slice(0, 8).toUpperCase(),
    waktu: waktuBaris(t.waktu, harian),
    kasir: namaKasir(t, pengguna),
    item: jumlahItem(t),
    metode: labelMetode(t.metode),
    diskon: Number(t.diskon) || 0,
    total: Number(t.total) || 0,
  }))

  const labelPeriode = harian
    ? tanggalPanjang(dari)
    : `${tanggalPanjang(dari)} – ${tanggalPanjang(sampai)}`

  return {
    jenis,
    judul: JUDUL_PERIODE[jenis] || JUDUL_PERIODE.harian,
    outlet: toko?.nama || 'Biber Food & Drink',
    alamat: toko?.alamat || '',
    telepon: toko?.telepon || '',
    periode: labelPeriode,
    hari: harian ? NAMA_HARI[dari.getDay()] : '',
    dicetak: `${tanggalPanjang(sekarang)} ${jam(sekarang)} WIB`,
    pencetak: pencetak.nama || '-',
    pencetakPeran: pencetak.peran || '-',
    keuangan,
    status,
    labaBersih,
    omzet,
    totalItem: total.item,
    totalDiskon: diskon,
    metode,
    totalMetode,
    biaya,
    totalBiaya: operasional,
    transaksi: daftar,
    totalTransaksi: daftar.length,
    namaFile: `laporan-${jenis}-${slug(toko?.nama)}-${kunciTanggal(sekarang)}`,
  }
}

// Lama periode untuk baris "Periode" di Excel (harian = 1 hari).
export const labelJenisPeriode = jenis => LABEL_JENIS[jenis] || LABEL_JENIS.harian
