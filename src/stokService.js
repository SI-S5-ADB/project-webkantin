import { db } from './db'
import { collection, doc, runTransaction, increment, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth } from './firebase'

const pad = n => String(n).padStart(2, '0')
const kunciHari = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

let sibuk = false

// Semua penulisan lewat sini.
// - Cek internet dulu (tanpa internet: langsung gagal, tidak diantre).
// - Pakai transaksi Firestore: tidak diantre saat offline, jadi data tidak "muncul belakangan".
// - Kunci anti klik ganda: simpan kedua ditolak selama simpan pertama masih berjalan.
async function tulis(fn) {
  if (!db) throw new Error('Firebase belum terkonfigurasi')
  if (!navigator.onLine) throw new Error('Tidak ada koneksi internet. Data belum disimpan.')
  if (sibuk) throw new Error('Penyimpanan sebelumnya masih berjalan, tunggu sebentar.')
  sibuk = true
  try {
    await runTransaction(db, fn)
  } catch (err) {
    if (err.code === 'unavailable' || /offline/i.test(err.message)) {
      throw new Error('Koneksi internet bermasalah. Data belum disimpan.')
    }
    throw err
  } finally {
    sibuk = false
  }
}

// Penjualan: cek stok cukup, simpan transaksi, kurangi stok (semua berhasil atau semua gagal)
// Metode bayar disimpan apa adanya supaya laporan bisa memisahkan tunai/QRIS/transfer/kartu.
export const METODE_BAYAR = ['tunai', 'qris', 'transfer', 'kartu']

export async function simpanPenjualan(keranjang, bayar, metode = 'tunai') {
  const caraBayar = METODE_BAYAR.includes(metode) ? metode : 'tunai'
  const total = keranjang.reduce((s, i) => s + (i.sell ?? i.hargaJual ?? 0) * i.qty, 0)
  // Non-tunai dibayar pas: uang diterima = total, kembalian 0.
  const diterima = caraBayar === 'tunai' ? Number(bayar) || 0 : total
  const trxRef = doc(collection(db, 'transaksi'))
  const refs = keranjang.map(i => doc(db, 'barang', i.id))

  // Ringkasan harian: Dashboard/Laporan cukup membaca dokumen ini (hemat kuota baca)
  const sekarang = new Date()
  const hppTotal = keranjang.reduce((s, i) => s + (i.buy ?? i.hargaModal ?? 0) * i.qty, 0)
  const itemTotal = keranjang.reduce((s, i) => s + i.qty, 0)
  const produk = {}
  keranjang.forEach(i => {
    produk[i.id] = {
      nama: i.name || i.nama || '',
      qty: increment(i.qty),
      omzet: increment((i.sell ?? i.hargaJual ?? 0) * i.qty),
    }
  })
  const ringkasanRef = doc(db, 'ringkasanHarian', kunciHari(sekarang))

  const struk = {
    id: trxRef.id,
    waktu: sekarang,
    kasir: auth?.currentUser?.email || '',
    metode: caraBayar,
    total,
    bayar: diterima,
    kembalian: diterima - total,
    items: keranjang.map(i => ({
      nama: i.name || i.nama || '',
      qty: i.qty,
      hargaJual: i.sell ?? i.hargaJual ?? 0,
    })),
  }

  await tulis(async tx => {
    const snaps = await Promise.all(refs.map(r => tx.get(r)))
    snaps.forEach((snap, idx) => {
      const i = keranjang[idx]
      const stok = snap.exists() ? snap.data().stok ?? 0 : 0
      if (stok < i.qty) throw new Error(`Stok ${i.name || i.nama} tidak cukup (sisa ${stok})`)
    })

    tx.set(trxRef, {
      waktu: serverTimestamp(),
      metode: caraBayar,
      kasir: auth?.currentUser?.email || '',
      total,
      bayar: diterima,
      kembalian: diterima - total,
      items: keranjang.map(i => ({
        kode: i.id,
        nama: i.name || i.nama || '',
        qty: i.qty,
        hargaJual: i.sell ?? i.hargaJual ?? 0,
        hargaModal: i.buy ?? i.hargaModal ?? 0, // harga SAAT transaksi, untuk HPP aktual
      })),
    })
    keranjang.forEach((i, idx) => tx.update(refs[idx], { stok: increment(-i.qty) }))
    tx.set(
      ringkasanRef,
      {
        tanggal: kunciHari(sekarang),
        omzet: increment(total),
        hpp: increment(hppTotal),
        transaksi: increment(1),
        item: increment(itemTotal),
        jam: { [pad(sekarang.getHours())]: { omzet: increment(total), hpp: increment(hppTotal) } },
        produk,
      },
      { merge: true }
    )
  })

  // Data untuk struk (waktu & id transaksi yang baru dibuat).
  return struk
}

// Barang masuk: tambah stok + catat riwayat
export async function simpanBarangMasuk(kode, qty, hargaBeli) {
  await tulis(async tx => {
    tx.update(doc(db, 'barang', kode), { stok: increment(qty) })
    tx.set(doc(collection(db, 'pergerakanStok')), {
      kode, jenis: 'masuk', qty, hargaBeli, waktu: serverTimestamp(),
      // Belum diproses: muncul di lonceng sampai ditandai di halaman Barang Masuk.
      diproses: false,
    })
  })
}

// Tandai barang masuk sudah diproses (hilang dari lonceng notifikasi).
export async function tandaiBarangMasukDiproses(ids) {
  if (!ids.length) return
  await tulis(async tx => {
    for (const id of ids) {
      const ref = doc(db, 'pergerakanStok', id)
      const snap = await tx.get(ref)
      if (!snap.exists() || snap.data().diproses !== false) continue
      tx.update(ref, { diproses: true })
    }
  })
}

// Stok opname: daftar = [{ kode, stokSistem, stokFisik }]
export async function simpanOpname(daftar) {
  await tulis(async tx => {
    for (const d of daftar) {
      tx.update(doc(db, 'barang', d.kode), { stok: d.stokFisik })
      tx.set(doc(collection(db, 'pergerakanStok')), {
        kode: d.kode,
        jenis: 'opname',
        qty: d.stokFisik - d.stokSistem,
        stokSistem: d.stokSistem,
        stokFisik: d.stokFisik,
        waktu: serverTimestamp(),
      })
    }
  })
}

// Tambah barang baru (Data Barang)
export async function simpanBarangBaru(b) {
  await tulis(async tx => {
    tx.set(doc(db, 'barang', b.kode), { ...b, aktif: true, createdAt: serverTimestamp() })
  })
}

// Tambah kategori sendiri (REV-006): disimpan di pengaturan/kategori agar
// kategori yang sama tersedia di semua perangkat.
// Pengaturan toko (pengaturan/toko): hanya admin yang boleh menulis (rules).
export async function simpanPengaturanToko(data) {
  await setDoc(
    doc(db, 'pengaturan', 'toko'),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true }
  )
}

export async function simpanKategoriBaru(nama) {
  await tulis(async tx => {
    const ref = doc(db, 'pengaturan', 'kategori')
    const snap = await tx.get(ref)
    const daftar = snap.exists() ? snap.data().daftar || [] : []
    if (daftar.some(k => String(k).toLowerCase() === nama.toLowerCase())) {
      throw new Error('Kategori sudah ada')
    }
    tx.set(ref, { daftar: [...daftar, nama] }, { merge: true })
  })
}
// Pengeluaran operasional (REV-003): catat biaya di luar HPP.
// Ringkasan harian ikut disesuaikan dalam transaksi yang sama, jadi Laporan
// tetap membaca satu dokumen per hari.
const ringkasanRef = tanggal => doc(db, 'ringkasanHarian', tanggal)

async function ubahRingkasan(tx, tanggal, nominal) {
  tx.set(ringkasanRef(tanggal), { tanggal, operasional: increment(nominal) }, { merge: true })
}

export async function simpanPengeluaran({ tanggal, keterangan, nominal }) {
  const nilai = Math.round(nominal)
  await tulis(async tx => {
    tx.set(doc(collection(db, 'pengeluaran')), {
      tanggal,
      keterangan,
      nominal: nilai,
      dibuatOleh: auth?.currentUser?.email || '',
      waktu: serverTimestamp(),
    })
    ubahRingkasan(tx, tanggal, nilai)
  })
}

// Edit pengeluaran: kalau tanggal pindah, ringkasan tanggal lama dikurangi
// dan ringkasan tanggal baru ditambah.
export async function ubahPengeluaran(id, { tanggal, keterangan, nominal }) {
  const nilai = Math.round(nominal)
  const ref = doc(db, 'pengeluaran', id)
  await tulis(async tx => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Pengeluaran tidak ditemukan')
    const lama = snap.data()
    tx.update(ref, { tanggal, keterangan, nominal: nilai })
    if (lama.tanggal !== tanggal) {
      ubahRingkasan(tx, lama.tanggal, -(lama.nominal || 0))
      ubahRingkasan(tx, tanggal, nilai)
    } else if (nilai !== (lama.nominal || 0)) {
      ubahRingkasan(tx, tanggal, nilai - (lama.nominal || 0))
    }
  })
}

export async function hapusPengeluaran(id) {
  const ref = doc(db, 'pengeluaran', id)
  await tulis(async tx => {
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Pengeluaran tidak ditemukan')
    const lama = snap.data()
    tx.delete(ref)
    ubahRingkasan(tx, lama.tanggal, -(lama.nominal || 0))
  })
}

// Peran akun (REV-001): dokumen users/{uid} dipakai aplikasi dan Firestore Rules.
// Akun yang mendaftar sendiri selalu berstatus "menunggu" (lihat firestore.rules:
// create hanya boleh role 'menunggu'); admin yang menyetujui dan memilih peran.
export async function daftarkanPengguna({ uid, email, nama }) {
  await tulis(async tx => {
    const ref = doc(db, 'users', uid)
    const snap = await tx.get(ref)
    if (snap.exists()) return
    tx.set(ref, { email, nama, role: 'menunggu', waktu: serverTimestamp() })
  })
}

// Hapus akun dari daftar pengguna: hanya dokumen users/{uid}. Data lain
// (transaksi, dst.) tidak disentuh — nama kasir di transaksi tersimpan sebagai teks.
export async function hapusPengguna(uid) {
  await tulis(async tx => {
    const ref = doc(db, 'users', uid)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Pengguna tidak ditemukan')
    tx.delete(ref)
  })
}

export async function simpanPeranPengguna(uid, role) {
  await tulis(async tx => {
    const ref = doc(db, 'users', uid)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Pengguna tidak ditemukan')
    tx.update(ref, { role })
  })
}

// Edit barang yang sudah ada: update dokumen barang/{kode} yang sama, bukan membuat ID baru.
// Stok tidak ikut diubah di sini (lewat Barang Masuk / Stok Opname).
export async function simpanEditBarang(kode, data) {
  await tulis(async tx => {
    const ref = doc(db, 'barang', kode)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Barang tidak ditemukan')
    tx.update(ref, { ...data, updatedAt: serverTimestamp() })
  })
}

// Nonaktifkan/aktifkan barang tanpa menghapus dokumennya: transaksi lama tetap
// utuh, dan barang nonaktif dilewati Kasir, scan barcode, serta notifikasi stok.
export async function setBarangAktif(kode, aktif) {
  await tulis(async tx => {
    const ref = doc(db, 'barang', kode)
    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error('Barang tidak ditemukan')
    tx.update(ref, { aktif: !!aktif, updatedAt: serverTimestamp() })
  })
}