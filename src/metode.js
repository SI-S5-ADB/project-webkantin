// Satu sumber label metode bayar untuk kasir, laporan layar, PDF, dan Excel.
// Modul murni: tidak menarik Firestore supaya halaman kasir tetap ringan.
export const METODE_BAYAR = ['tunai', 'qris', 'transfer', 'kartu']

export const LABEL_METODE = {
  tunai: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  kartu: 'Kartu Debit/Kredit',
}

export const labelMetode = m => LABEL_METODE[String(m || 'tunai').toLowerCase()] || String(m || 'Tunai')
