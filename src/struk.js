// Penyusun teks struk (murni, tanpa Firebase) dipakai untuk tombol Bagikan/Salin
// dan sebagai isi struk yang dicetak. Lebar kertas 58/80 mm hanya mengatur CSS.
import { labelMetode } from './metode'

const rp = n => 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0))

const jam = d =>
  d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '-'

export const tanggalStruk = d =>
  d ? d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'

export const namaToko = toko => toko?.nama || 'Biber Food & Drink'

// CSS @page untuk ukuran kertas struk (58/80 mm). Disuntik saat mencetak agar
// tidak bertabrakan dengan @page A4 milik laporan keuangan.
export function pageCss(lebarMm) {
  const mm = lebarMm === '80' || lebarMm === 80 ? '80' : '58'
  const margin = mm === '58' ? '2mm' : '3mm'
  return `@page{size:${mm}mm auto;margin:${margin}}`
}

// Baris teks struk. `lebar` = jumlah karakter per baris (58mm ~ 32, 80mm ~ 42).
export function strukTeks({ toko = {}, trx = {}, lebar = 32, salinan = false }) {
  const garis = '-'.repeat(lebar)
  const baris = []
  const kiriKanan = (kiri, kanan) => {
    const teksKiri = String(kiri)
    const teksKanan = String(kanan)
    const spasi = Math.max(1, lebar - teksKiri.length - teksKanan.length)
    return teksKiri + ' '.repeat(spasi) + teksKanan
  }

  baris.push(namaToko(toko))
  if (toko.alamat) baris.push(toko.alamat)
  if (toko.telepon) baris.push('Telp. ' + toko.telepon)
  if (salinan) baris.push('*** SALINAN ***')
  baris.push(garis)
  baris.push(`${tanggalStruk(trx.waktu)} ${jam(trx.waktu)}`)
  baris.push(`Kasir: ${trx.kasir || '-'}`)
  if (trx.id) baris.push(`No: #${String(trx.id).slice(0, 8).toUpperCase()}`)
  baris.push(garis)
  ;(trx.items || []).forEach(i => {
    baris.push(i.nama || i.name || '-')
    baris.push(kiriKanan(`  ${i.qty} x ${rp(i.hargaJual)}`, rp((i.hargaJual || 0) * (i.qty || 0))))
  })
  baris.push(garis)
  baris.push(kiriKanan('Total', rp(trx.total)))
  baris.push(kiriKanan(`Bayar (${labelMetode(trx.metode)})`, rp(trx.bayar)))
  if (Number(trx.kembalian) > 0) baris.push(kiriKanan('Kembalian', rp(trx.kembalian)))
  baris.push(garis)
  if (toko.strukFooter) baris.push(toko.strukFooter)
  baris.push('Terima kasih')
  return baris.join('\n')
}
