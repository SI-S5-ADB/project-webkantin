// Laporan keuangan -> berkas Excel (.xlsx) berisi 3 sheet:
// Ringkasan, Transaksi, Biaya Operasional. Angka nominal ditulis sebagai angka
// dengan format "Rp #,##0", jadi bisa langsung di-SUM() di Excel/WPS mobile.
import { buatXlsx, GAYA } from './xlsx'
import { unduhBerkas } from './unduh'

const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const sel = (v, s = GAYA.sel) => ({ v, s })

function sheetRingkasan(lap) {
  const baris = [
    [sel(lap.judul, GAYA.judul)],
    [sel('Outlet', GAYA.sel), lap.outlet],
    ...(lap.alamat ? [[sel('Alamat', GAYA.sel), lap.alamat]] : []),
    ...(lap.telepon ? [[sel('Telepon', GAYA.sel), lap.telepon]] : []),
    [sel('Periode', GAYA.sel), lap.periode],
    [sel('Dicetak', GAYA.sel), lap.dicetak],
    [sel('Dicetak oleh', GAYA.sel), `${lap.pencetak} (${lap.pencetakPeran})`],
    [],
    [sel('A. Ringkasan Keuangan', GAYA.judul)],
    [sel('Keterangan', GAYA.kepala), sel('Nilai', GAYA.kepala), sel('Catatan', GAYA.kepala)],
  ]
  for (const r of lap.keuangan) {
    const uang = /omzet|bersih|kotor|diskon|modal|operasional/i.test(r.label) && r.label !== 'Total transaksi' && r.label !== 'Total item terjual'
    baris.push([
      sel(r.label, r.tebal ? GAYA.total : GAYA.sel),
      sel(r.potongan ? -r.angka : r.angka, r.tebal ? GAYA.totalUang : uang ? GAYA.uang : GAYA.sel),
      r.catatan || '',
    ])
  }
  baris.push([sel('Status', GAYA.total), sel(lap.status, GAYA.total)])
  baris.push([])
  baris.push([sel('B. Ringkasan Metode Pembayaran', GAYA.judul)])
  baris.push([
    sel('Metode Bayar', GAYA.kepala),
    sel('Jumlah Transaksi', GAYA.kepala),
    sel('Total Uang Masuk (Rp)', GAYA.kepala),
  ])
  if (lap.metode.length === 0) {
    baris.push([sel('Tidak ada transaksi pada periode ini'), '', ''])
  }
  for (const m of lap.metode) {
    baris.push([sel(m.metode), sel(m.jumlah), sel(m.total, GAYA.uang)])
  }
  baris.push([sel('Total', GAYA.total), sel(lap.totalTransaksi, GAYA.total), sel(lap.totalMetode, GAYA.totalUang)])
  return { nama: 'Ringkasan', lebar: [34, 18, 26], baris }
}

function sheetTransaksi(lap) {
  const baris = [
    [sel(lap.judul, GAYA.judul)],
    [sel('Periode', GAYA.sel), lap.periode],
    [],
    [
      sel('No', GAYA.kepala),
      sel('No. Transaksi', GAYA.kepala),
      sel('Waktu', GAYA.kepala),
      sel('Kasir', GAYA.kepala),
      sel('Jumlah Item', GAYA.kepala),
      sel('Metode Bayar', GAYA.kepala),
      sel('Diskon (Rp)', GAYA.kepala),
      sel('Total Bayar (Rp)', GAYA.kepala),
    ],
  ]
  if (lap.transaksi.length === 0) baris.push([sel('Tidak ada transaksi pada periode ini')])
  for (const t of lap.transaksi) {
    baris.push([
      sel(t.no),
      sel(t.kode),
      sel(t.waktu),
      sel(t.kasir),
      sel(t.item),
      sel(t.metode),
      sel(t.diskon, GAYA.uang),
      sel(t.total, GAYA.uang),
    ])
  }
  if (lap.transaksi.length) {
    baris.push([
      sel('', GAYA.total),
      sel('Total', GAYA.total),
      sel('', GAYA.total),
      sel('', GAYA.total),
      sel(lap.totalItem, GAYA.total),
      sel('', GAYA.total),
      sel(lap.totalDiskon, GAYA.totalUang),
      sel(lap.totalMetode, GAYA.totalUang),
    ])
  }
  return { nama: 'Transaksi', lebar: [5, 14, 16, 26, 11, 15, 14, 16], baris }
}

function sheetBiaya(lap) {
  const baris = [
    [sel(lap.judul, GAYA.judul)],
    [sel('C. Rincian Biaya Operasional', GAYA.judul)],
    [sel('Periode', GAYA.sel), lap.periode],
    [],
    [sel('No', GAYA.kepala), sel('Waktu', GAYA.kepala), sel('Kategori/Keterangan', GAYA.kepala), sel('Nominal (Rp)', GAYA.kepala)],
  ]
  if (lap.biaya.length === 0) {
    baris.push([sel('Tidak ada biaya operasional')])
  }
  for (const b of lap.biaya) {
    baris.push([sel(b.no), sel(b.waktu), sel(b.keterangan), sel(b.nominal, GAYA.uang)])
  }
  baris.push([sel('', GAYA.total), sel('', GAYA.total), sel('Total', GAYA.total), sel(lap.totalBiaya, GAYA.totalUang)])
  return { nama: 'Biaya Operasional', lebar: [5, 16, 46, 16], baris }
}

export function unduhExcel(lap) {
  const data = buatXlsx([sheetRingkasan(lap), sheetTransaksi(lap), sheetBiaya(lap)])
  unduhBerkas(new Blob([data], { type: MIME }), `${lap.namaFile}.xlsx`)
}
