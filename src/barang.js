// Aturan tunggal barang aktif: `aktif` tidak ada (data lama) = aktif; hanya
// `false` yang berarti nonaktif. Dipakai Kasir, scan barcode, notifikasi stok,
// Dashboard, dan keranjang supaya semuanya konsisten.
export const barangAktif = p => p?.aktif !== false

export const hanyaAktif = daftar => daftar.filter(barangAktif)
