#!/usr/bin/env node
// Uji firestore.rules per peran memakai Firebase Rules API (projects:test).
// Tidak butuh Java/emulator: cukup login Firebase CLI (`firebase login`) atau
// isi FIREBASE_ACCESS_TOKEN.
//
//   node scripts/uji-rules.mjs            # semua kasus
//   node scripts/uji-rules.mjs --json     # plus hasil mentah per kasus
//
// Keluar dengan kode 1 kalau ada kasus yang tidak sesuai harapan.

import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..')
const PROYEK = process.env.FIREBASE_PROJECT || 'biber-food'
const RULES = readFileSync(join(AKAR, 'firestore.rules'), 'utf8')

// ---- token ----
// Kredensial aplikasi terpasang milik Firebase CLI (bukan rahasia proyek).
const CLI_ID = '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com'
const CLI_SECRET = 'j9iVZfS8kkCEFUPaAeJV0sAi'

function configCli() {
  const dasar = process.env.XDG_CONFIG_HOME || join(homedir(), '.config')
  for (const lokasi of [
    join(dasar, 'configstore', 'firebase-tools.json'),
    join(homedir(), '.configstore', 'firebase-tools.json'),
  ]) {
    if (existsSync(lokasi)) return JSON.parse(readFileSync(lokasi, 'utf8'))
  }
  return null
}

async function tokenAkses() {
  if (process.env.FIREBASE_ACCESS_TOKEN) return process.env.FIREBASE_ACCESS_TOKEN
  const cfg = configCli()
  const refresh = cfg?.tokens?.refresh_token
  if (!refresh) {
    throw new Error('Tidak ada kredensial Firebase CLI. Jalankan: firebase login')
  }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refresh,
      client_id: CLI_ID,
      client_secret: CLI_SECRET,
    }),
  })
  if (!res.ok) throw new Error(`Gagal mengambil token: ${res.status} ${await res.text()}`)
  return (await res.json()).access_token
}

// ---- context per peran ----
const AKUN = {
  admin: 'uid-admin',
  operator: 'uid-operator',
  kasir: 'uid-kasir',
  menunggu: 'uid-menunggu',
  admin2: 'uid-admin2',
  ditolak: 'uid-ditolak',
}

const authUntuk = peran =>
  peran === 'tanpa-login' ? null : { uid: AKUN[peran], token: { email: `${peran}@biber.test`, email_verified: true } }

function mocksUntuk(peran) {
  if (peran === 'tanpa-login') return []
  const uid = AKUN[peran]
  const path = `/databases/(default)/documents/users/${uid}`
  return [
    {
      function: 'get',
      args: [{ exactValue: path }],
      result: { value: { data: { role: peran }, __name__: `projects/${PROYEK}/databases/(default)/documents/users/${uid}` } },
    },
    { function: 'exists', args: [{ exactValue: path }], result: { value: true } },
  ]
}

const kunciUid = peran => (peran === 'tanpa-login' ? 'uid-menunggu' : AKUN[peran])

const kasus = []
function uji(nama, harap, peran, method, path, dataBaru, dataLama) {
  const req = { path, method, auth: authUntuk(peran) }
  // Firestore menyerahkan dokumen hasil merge pada update, bukan hanya field
  // yang dikirim, jadi tes harus meniru bentuk itu.
  const data = method === 'update' && dataLama && dataBaru ? { ...dataLama, ...dataBaru } : dataBaru
  if (data) req.resource = { data }
  const item = { nama, harap, peran, request: req, functionMocks: mocksUntuk(peran) }
  if (dataLama) item.resource = { data: dataLama }
  kasus.push(item)
}

// ---- data contoh (nama field sama dengan yang dipakai aplikasi) ----
const WAKTU = '2026-12-22T10:30:00Z'
const BARANG_LAMA = {
  nama: 'ASTOR Mini',
  kategori: 'Snack',
  hargaModal: 3000,
  hargaJual: 5000,
  batasMinimal: 2,
  unit: 'pcs',
  barcode: '',
  stok: 10,
  aktif: true,
}
const BARANG_BARU = {
  kode: 'SKU-9999999',
  nama: 'Barang Uji',
  kategori: 'Snack',
  hargaModal: 2000,
  hargaJual: 3500,
  batasMinimal: 1,
  unit: 'pcs',
  barcode: '8991234567891',
  stok: 5,
  aktif: true,
  createdAt: WAKTU,
}
const TRANSAKSI_LAMA = {
  waktu: WAKTU,
  metode: 'tunai',
  kasir: 'kasir@biber.test',
  total: 10000,
  bayar: 20000,
  kembalian: 10000,
  items: [{ kode: 'SKU-9999999', nama: 'Barang Uji', qty: 2, hargaJual: 5000, hargaModal: 3000 }],
}
const PENGELUARAN_LAMA = {
  tanggal: '2026-12-22',
  keterangan: 'Listrik',
  nominal: 50000,
  dibuatOleh: 'operator@biber.test',
  waktu: WAKTU,
}
const PERGERAKAN_LAMA = {
  kode: 'SKU-9999999',
  jenis: 'masuk',
  qty: 5,
  hargaBeli: 3000,
  waktu: WAKTU,
  diproses: false,
}
const RINGKASAN_LAMA = {
  tanggal: '2026-12-22',
  omzet: 10000,
  hpp: 6000,
  transaksi: 1,
  item: 2,
  jam: { '10': { omzet: 10000, hpp: 6000 } },
  produk: { 'SKU-9999999': { nama: 'Barang Uji', qty: 2, omzet: 10000 } },
}
const TOKO_LAMA = {
  nama: 'Biber Food & Drink',
  alamat: '',
  telepon: '',
  strukFooter: '',
  tampilkanLogo: true,
  batasMinimalStandar: 0,
}
const KATEGORI_LAMA = { daftar: ['Snack'] }
const USERS_MENUNGGU = { email: 'menunggu@biber.test', nama: 'Akun Menunggu', role: 'menunggu', waktu: WAKTU }
const USERS_ADMIN = { email: 'admin@biber.test', nama: 'Admin', role: 'admin', waktu: WAKTU }
const USERS_ADMIN2 = { email: 'admin2@biber.test', nama: 'Admin Dua', role: 'admin', waktu: WAKTU }
const USERS_KASIR = { email: 'kasir@biber.test', nama: 'Kasir', role: 'kasir', waktu: WAKTU }
const USERS_DITOLAK = { email: 'ditolak@biber.test', nama: 'Akun Ditolak', role: 'ditolak', waktu: WAKTU }

const f = path => `/databases/(default)/documents/${path}`
const P = (peran, nama) => (peran === 'tanpa-login' ? 'uid-menunggu' : AKUN[peran])

// ---- BARANG ----
uji('admin baca barang', 'ALLOW', 'admin', 'get', f('barang/SKU-9999999'))
uji('operator baca barang', 'ALLOW', 'operator', 'get', f('barang/SKU-9999999'))
uji('kasir baca barang', 'ALLOW', 'kasir', 'get', f('barang/SKU-9999999'))
uji('menunggu baca barang', 'DENY', 'menunggu', 'get', f('barang/SKU-9999999'))
uji('tanpa login baca barang', 'DENY', 'tanpa-login', 'get', f('barang/SKU-9999999'))

uji('kasir kurangi stok', 'ALLOW', 'kasir', 'update', f('barang/SKU-9999999'), { stok: 7 }, BARANG_LAMA)
uji('kasir ubah harga jual', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { hargaJual: 1000 }, BARANG_LAMA)
uji('kasir ubah stok dan harga', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { stok: 7, hargaJual: 1000 }, BARANG_LAMA)
uji('kasir ubah stok jadi negatif', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { stok: -1 }, BARANG_LAMA)
uji('kasir ubah stok jadi teks', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { stok: '10' }, BARANG_LAMA)
uji('kasir naikkan stok', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { stok: 20 }, BARANG_LAMA)
uji('operator nonaktifkan barang', 'ALLOW', 'operator', 'update', f('barang/SKU-9999999'), { aktif: false }, BARANG_LAMA)
uji('kasir nonaktifkan barang', 'DENY', 'kasir', 'update', f('barang/SKU-9999999'), { aktif: false }, BARANG_LAMA)
uji('operator aktif bukan boolean', 'DENY', 'operator', 'update', f('barang/SKU-9999999'), { aktif: 'tidak' }, BARANG_LAMA)
uji('kasir tambah barang', 'DENY', 'kasir', 'create', f('barang/SKU-8888888'), BARANG_BARU)
uji('kasir hapus barang', 'DENY', 'kasir', 'delete', f('barang/SKU-9999999'), null, BARANG_LAMA)

uji('operator tambah barang valid', 'ALLOW', 'operator', 'create', f('barang/SKU-8888888'), BARANG_BARU)
uji('operator tambah barang stok negatif', 'DENY', 'operator', 'create', f('barang/SKU-8888888'), { ...BARANG_BARU, stok: -2 })
uji('operator tambah barang tanpa harga', 'DENY', 'operator', 'create', f('barang/SKU-8888888'), { kode: 'SKU-8888888', nama: 'Tanpa Harga', stok: 1 })
uji('operator tambah barang nama kosong', 'DENY', 'operator', 'create', f('barang/SKU-8888888'), { ...BARANG_BARU, nama: '' })
uji('operator ubah harga', 'ALLOW', 'operator', 'update', f('barang/SKU-9999999'), { hargaJual: 6000 }, BARANG_LAMA)
uji('operator ubah stok negatif', 'DENY', 'operator', 'update', f('barang/SKU-9999999'), { stok: -5 }, BARANG_LAMA)
uji('operator ubah harga jadi teks', 'DENY', 'operator', 'update', f('barang/SKU-9999999'), { hargaJual: '5000' }, BARANG_LAMA)
uji('operator hapus barang', 'ALLOW', 'operator', 'delete', f('barang/SKU-9999999'), null, BARANG_LAMA)
uji('admin ubah barang', 'ALLOW', 'admin', 'update', f('barang/SKU-9999999'), { nama: 'ASTOR Besar', hargaJual: 7000 }, BARANG_LAMA)

// ---- TRANSAKSI ----
uji('kasir baca transaksi', 'ALLOW', 'kasir', 'get', f('transaksi/t1'))
uji('menunggu baca transaksi', 'DENY', 'menunggu', 'get', f('transaksi/t1'))
uji('menunggu baca pengeluaran', 'DENY', 'menunggu', 'get', f('pengeluaran/p1'))
uji('menunggu baca pergerakan stok', 'DENY', 'menunggu', 'get', f('pergerakanStok/m1'))
uji('menunggu baca ringkasan harian', 'DENY', 'menunggu', 'get', f('ringkasanHarian/2026-12-22'))
uji('menunggu baca kategori', 'DENY', 'menunggu', 'get', f('pengaturan/kategori'))
uji('menunggu baca akun orang lain', 'DENY', 'menunggu', 'get', f('users/uid-admin'))
uji('menunggu simpan transaksi', 'DENY', 'menunggu', 'create', f('transaksi/t2'), TRANSAKSI_LAMA)
uji('menunggu tulis toko', 'DENY', 'menunggu', 'update', f('pengaturan/toko'), { ...TOKO_LAMA, nama: 'X' }, TOKO_LAMA)
uji('kasir simpan transaksi', 'ALLOW', 'kasir', 'create', f('transaksi/t1'), TRANSAKSI_LAMA)
uji('operator simpan transaksi', 'ALLOW', 'operator', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, kasir: 'operator@biber.test' })
uji('kasir transaksi atas nama orang lain', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, kasir: 'admin@biber.test' })
uji('kasir transaksi metode asing', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, metode: 'bonus' })
uji('kasir transaksi kembalian tidak cocok', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, kembalian: 5000 })
uji('menunggu simpan transaksi', 'DENY', 'menunggu', 'create', f('transaksi/t1'), TRANSAKSI_LAMA)
uji('kasir transaksi total negatif', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, total: -5000 })
uji('kasir transaksi bayar kurang', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, bayar: 1000, kembalian: -9000 })
uji('kasir transaksi tanpa item', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, items: [] })
uji('kasir transaksi tanpa waktu', 'DENY', 'kasir', 'create', f('transaksi/t1'), { ...TRANSAKSI_LAMA, waktu: undefined })
uji('kasir ubah transaksi', 'DENY', 'kasir', 'update', f('transaksi/t1'), { total: 1 }, TRANSAKSI_LAMA)
uji('kasir hapus transaksi', 'DENY', 'kasir', 'delete', f('transaksi/t1'), null, TRANSAKSI_LAMA)
uji('admin hapus transaksi', 'ALLOW', 'admin', 'delete', f('transaksi/t1'), null, TRANSAKSI_LAMA)

// ---- PENGELUARAN ----
uji('operator baca pengeluaran', 'ALLOW', 'operator', 'get', f('pengeluaran/p1'))
uji('kasir baca pengeluaran', 'DENY', 'kasir', 'get', f('pengeluaran/p1'))
uji('kasir tulis pengeluaran', 'DENY', 'kasir', 'create', f('pengeluaran/p2'), PENGELUARAN_LAMA)
uji('operator simpan pengeluaran', 'ALLOW', 'operator', 'create', f('pengeluaran/p1'), PENGELUARAN_LAMA)
uji('admin simpan pengeluaran', 'ALLOW', 'admin', 'create', f('pengeluaran/p1'), PENGELUARAN_LAMA)
uji('kasir simpan pengeluaran', 'DENY', 'kasir', 'create', f('pengeluaran/p1'), PENGELUARAN_LAMA)
uji('operator pengeluaran negatif', 'DENY', 'operator', 'create', f('pengeluaran/p1'), { ...PENGELUARAN_LAMA, nominal: -1 })
uji('operator pengeluaran tanggal salah', 'DENY', 'operator', 'create', f('pengeluaran/p1'), { ...PENGELUARAN_LAMA, tanggal: '22/12/2026' })
uji('operator pengeluaran bulan salah', 'DENY', 'operator', 'create', f('pengeluaran/p1'), { ...PENGELUARAN_LAMA, tanggal: '2026-13-22' })
uji('operator ubah pengeluaran', 'ALLOW', 'operator', 'update', f('pengeluaran/p1'), { nominal: 75000 }, PENGELUARAN_LAMA)
uji('admin hapus pengeluaran', 'ALLOW', 'admin', 'delete', f('pengeluaran/p1'), null, PENGELUARAN_LAMA)

// ---- PERGERAKAN STOK ----
uji('kasir baca pergerakan', 'DENY', 'kasir', 'get', f('pergerakanStok/m1'))
uji('operator baca pergerakan', 'ALLOW', 'operator', 'get', f('pergerakanStok/m1'))
uji('operator catat barang masuk', 'ALLOW', 'operator', 'create', f('pergerakanStok/m1'), PERGERAKAN_LAMA)
uji('operator catat opname minus', 'ALLOW', 'operator', 'create', f('pergerakanStok/m2'), { kode: 'SKU-9999999', jenis: 'opname', qty: -3, waktu: WAKTU })
uji('kasir catat barang masuk', 'DENY', 'kasir', 'create', f('pergerakanStok/m1'), PERGERAKAN_LAMA)
uji('operator tandai diproses', 'ALLOW', 'operator', 'update', f('pergerakanStok/m1'), { diproses: true }, PERGERAKAN_LAMA)
uji('operator ubah qty pergerakan', 'DENY', 'operator', 'update', f('pergerakanStok/m1'), { qty: 50 }, PERGERAKAN_LAMA)
uji('admin hapus pergerakan', 'ALLOW', 'admin', 'delete', f('pergerakanStok/m1'), null, PERGERAKAN_LAMA)

// ---- RINGKASAN HARIAN ----
uji('kasir baca ringkasan', 'ALLOW', 'kasir', 'get', f('ringkasanHarian/2026-12-22'))
uji('menunggu baca ringkasan', 'DENY', 'menunggu', 'get', f('ringkasanHarian/2026-12-22'))
uji('kasir tulis ringkasan baru', 'ALLOW', 'kasir', 'create', f('ringkasanHarian/2026-12-22'), RINGKASAN_LAMA)
uji('kasir tambah omzet', 'ALLOW', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { omzet: 20000 }, RINGKASAN_LAMA)
uji('kasir ubah kunci asing', 'DENY', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { total: 5 }, RINGKASAN_LAMA)
uji('kasir omzet jadi teks', 'DENY', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { omzet: '20000' }, RINGKASAN_LAMA)
uji('operator tambah operasional', 'ALLOW', 'operator', 'update', f('ringkasanHarian/2026-12-22'), { operasional: 50000 }, RINGKASAN_LAMA)
uji('kasir turunkan omzet', 'DENY', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { omzet: 5000 }, RINGKASAN_LAMA)
uji('kasir pindahkan tanggal rekap', 'DENY', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { tanggal: '2026-12-23', omzet: 12000 }, RINGKASAN_LAMA)
uji('kasir turunkan jumlah transaksi', 'DENY', 'kasir', 'update', f('ringkasanHarian/2026-12-22'), { transaksi: 0, omzet: 12000 }, RINGKASAN_LAMA)

// ---- PENGATURAN TOKO ----
uji('kasir baca toko', 'ALLOW', 'kasir', 'get', f('pengaturan/toko'))
uji('operator baca toko', 'ALLOW', 'operator', 'get', f('pengaturan/toko'))
uji('menunggu baca toko', 'DENY', 'menunggu', 'get', f('pengaturan/toko'))
uji('tanpa login baca toko', 'DENY', 'tanpa-login', 'get', f('pengaturan/toko'))
uji('operator tulis toko', 'DENY', 'operator', 'update', f('pengaturan/toko'), { ...TOKO_LAMA, nama: 'Toko Lain' }, TOKO_LAMA)
uji('admin tulis toko', 'ALLOW', 'admin', 'update', f('pengaturan/toko'), { ...TOKO_LAMA, telepon: '0812-3456-7890' }, TOKO_LAMA)
uji('admin batas standar negatif', 'DENY', 'admin', 'update', f('pengaturan/toko'), { ...TOKO_LAMA, batasMinimalStandar: -1 }, TOKO_LAMA)
uji('admin nama toko kosong', 'DENY', 'admin', 'update', f('pengaturan/toko'), { ...TOKO_LAMA, nama: '' }, TOKO_LAMA)

// ---- PENGATURAN KATEGORI ----
uji('kasir baca kategori', 'ALLOW', 'kasir', 'get', f('pengaturan/kategori'))
uji('operator tambah kategori', 'ALLOW', 'operator', 'update', f('pengaturan/kategori'), { daftar: ['Snack', 'Minuman'] }, KATEGORI_LAMA)
uji('operator buat kategori pertama', 'ALLOW', 'operator', 'create', f('pengaturan/kategori'), { daftar: ['Snack'] })
uji('kasir buat kategori pertama', 'DENY', 'kasir', 'create', f('pengaturan/kategori'), { daftar: ['Snack'] })
uji('kasir tambah kategori', 'DENY', 'kasir', 'update', f('pengaturan/kategori'), { daftar: ['Snack', 'Minuman'] }, KATEGORI_LAMA)
uji('admin tambah kunci asing', 'DENY', 'admin', 'update', f('pengaturan/kategori'), { daftar: ['Snack'], lain: 1 }, KATEGORI_LAMA)

// ---- USERS ----
uji('menunggu baca akun sendiri', 'ALLOW', 'menunggu', 'get', f('users/uid-menunggu'))
uji('kasir baca akun lain', 'DENY', 'kasir', 'get', f('users/uid-menunggu'))
uji('admin baca akun lain', 'ALLOW', 'admin', 'get', f('users/uid-menunggu'))
uji('tanpa login baca akun', 'DENY', 'tanpa-login', 'get', f('users/uid-menunggu'))
uji('daftar sendiri peran menunggu', 'ALLOW', 'menunggu', 'create', f('users/uid-menunggu'), { ...USERS_MENUNGGU, email: 'menunggu@biber.test' })
uji('daftar sendiri peran admin', 'DENY', 'menunggu', 'create', f('users/uid-menunggu'), { ...USERS_MENUNGGU, role: 'admin' })
uji('daftar email tidak cocok token', 'DENY', 'menunggu', 'create', f('users/uid-menunggu'), { ...USERS_MENUNGGU, email: 'lain@biber.test' })
uji('admin ubah peran', 'ALLOW', 'admin', 'update', f('users/uid-menunggu'), { role: 'kasir' }, USERS_MENUNGGU)
uji('admin ubah peran tidak dikenal', 'DENY', 'admin', 'update', f('users/uid-menunggu'), { role: 'dewa' }, USERS_MENUNGGU)
uji('kasir ubah peran', 'DENY', 'kasir', 'update', f('users/uid-menunggu'), { role: 'admin' }, USERS_MENUNGGU)
uji('admin ubah nama (bukan peran)', 'DENY', 'admin', 'update', f('users/uid-menunggu'), { nama: 'Nama Baru' }, USERS_MENUNGGU)
uji('kasir ubah nama sendiri', 'ALLOW', 'kasir', 'update', f('users/uid-kasir'), { nama: 'Kasir Baru' }, USERS_KASIR)
uji('kasir ubah peran sendiri', 'DENY', 'kasir', 'update', f('users/uid-kasir'), { role: 'admin' }, USERS_KASIR)
uji('kasir ubah nama akun lain', 'DENY', 'kasir', 'update', f('users/uid-menunggu'), { nama: 'Nama Baru' }, USERS_MENUNGGU)
uji('kasir ubah nama sendiri jadi kosong', 'DENY', 'kasir', 'update', f('users/uid-kasir'), { nama: '' }, USERS_KASIR)
uji('menunggu ubah nama sendiri', 'DENY', 'menunggu', 'update', f('users/uid-menunggu'), { nama: 'Nama Baru' }, USERS_MENUNGGU)
uji('admin menolak akun (role ditolak)', 'ALLOW', 'admin', 'update', f('users/uid-menunggu'), { role: 'ditolak' }, USERS_MENUNGGU)
uji('admin pulihkan akun ditolak', 'ALLOW', 'admin', 'update', f('users/uid-ditolak'), { role: 'menunggu' }, USERS_DITOLAK)
uji('ditolak baca barang', 'DENY', 'ditolak', 'get', f('barang/SKU-9999999'))
uji('ditolak baca transaksi', 'DENY', 'ditolak', 'get', f('transaksi/t1'))
uji('ditolak baca pengaturan toko', 'DENY', 'ditolak', 'get', f('pengaturan/toko'))
uji('ditolak baca akun sendiri', 'ALLOW', 'ditolak', 'get', f('users/uid-ditolak'))
uji('ditolak ubah role sendiri', 'DENY', 'ditolak', 'update', f('users/uid-ditolak'), { role: 'kasir' }, USERS_DITOLAK)
uji('ditolak ubah nama sendiri', 'DENY', 'ditolak', 'update', f('users/uid-ditolak'), { nama: 'Nama Baru' }, USERS_DITOLAK)
uji('admin hapus akun sendiri', 'DENY', 'admin', 'delete', f('users/uid-admin'), null, USERS_ADMIN)
uji('admin hapus akun lain', 'ALLOW', 'admin', 'delete', f('users/uid-menunggu'), null, USERS_MENUNGGU)
uji('admin turunkan peran sendiri', 'DENY', 'admin', 'update', f('users/uid-admin'), { role: 'kasir' }, USERS_ADMIN)
uji('admin pertahankan peran sendiri', 'ALLOW', 'admin', 'update', f('users/uid-admin'), { role: 'admin' }, USERS_ADMIN)
uji('admin ubah peran admin lain', 'ALLOW', 'admin', 'update', f('users/uid-admin2'), { role: 'operator' }, USERS_ADMIN2)


// ---- jalankan ----
const kirim = kasus.map(k => {
  const req = { ...k.request }
  // field undefined tidak boleh ikut terkirim (kasus "tanpa waktu")
  if (req.resource?.data) {
    req.resource.data = Object.fromEntries(Object.entries(req.resource.data).filter(([, v]) => v !== undefined))
  }
  const item = { expectation: k.harap, request: req, functionMocks: k.functionMocks }
  if (k.resource) item.resource = k.resource
  return item
})

const token = await tokenAkses()
const res = await fetch(`https://firebaserules.googleapis.com/v1/projects/${PROYEK}:test`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    source: { files: [{ name: 'firestore.rules', content: RULES }] },
    testSuite: { testCases: kirim },
  }),
})

if (!res.ok) {
  console.error(`Rules API menolak (${res.status}): ${await res.text()}`)
  process.exit(2)
}
const hasil = await res.json()

const issues = (hasil.issues || []).filter(i => i.severity === 'ERROR')
if (issues.length) {
  console.error('Kesalahan sintaks rules:')
  for (const i of issues) console.error(` - ${i.sourcePosition?.line}: ${i.description}`)
  process.exit(2)
}

const baris = (hasil.testResults || []).map((r, i) => ({ ...kasus[i], hasil: r.state }))
const gagal = baris.filter(b => b.hasil !== 'SUCCESS')
const lebar = Math.max(...baris.map(b => b.nama.length))

for (const b of baris) {
  if (b.hasil !== 'SUCCESS') {
    const nilai = (b.hasil === 'FAILURE' ? 'TIDAK SESUAI' : b.hasil)
    console.log(`✗ ${b.nama.padEnd(lebar)}  harap ${b.harap}  → ${nilai}`)
  }
}
for (const b of baris.filter(b => b.hasil === 'SUCCESS')) {
  console.log(`✓ ${b.nama.padEnd(lebar)}  ${b.harap}`)
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(hasil, null, 1))
}

console.log(`\n${baris.length - gagal.length}/${baris.length} kasus sesuai harapan.`)
if (gagal.length) {
  console.error(`\n${gagal.length} kasus GAGAL — rules belum boleh dideploy.`)
  process.exit(1)
}
