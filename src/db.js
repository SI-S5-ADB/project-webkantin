import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { app } from './firebase'

// Modul terpisah supaya Firestore hanya diunduh setelah aplikasi dipakai
// (halaman login tidak menyentuh './db').
// Cache lokal (IndexedDB): katalog, harga, dan laporan tetap terbaca walau
// internet putus. Penulisan transaksi tetap menunggu koneksi (lihat tulis()
// di stokService): data tidak "muncul belakangan" tanpa disadari kasir.
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  : null
