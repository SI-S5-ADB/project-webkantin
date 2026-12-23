// Uji perilaku penyusun laporan: angka ringkasan, tanda pengurang, status,
// dan pemisahan metode bayar. Tidak menyentuh Firestore (modul di-mock).
import { describe, expect, it, vi } from 'vitest'

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => ({})),
  getDocs: vi.fn(async () => ({ docs: [] })),
  orderBy: vi.fn(() => ({})),
  query: vi.fn(() => ({})),
  where: vi.fn(() => ({})),
  Timestamp: { fromDate: vi.fn(() => ({})) },
}))
vi.mock('../src/db', () => ({ db: {} }))
vi.mock('../src/laporan', () => ({
  kunciTanggal: d =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
}))

import { susunLaporan, ringkasanDariTransaksi } from '../src/laporanSusun'

const hari = new Date(2026, 11, 22, 12, 0, 0)

const dasar = {
  jenis: 'harian',
  dari: hari,
  sampai: hari,
  ringkasan: [{ omzet: 80000, hpp: 100000, operasional: 27900, transaksi: 3, item: 4 }],
  transaksi: [
    { id: 'a1b2c3d4', waktu: new Date(2026, 11, 22, 8, 15), kasir: 'kasir@biber.test', items: [{ qty: 2 }], metode: 'tunai', total: 25000 },
    { id: 'e5f6a7b8', waktu: new Date(2026, 11, 22, 9, 30), kasir: 'kasir@biber.test', items: [{ qty: 1 }], metode: 'qris', total: 35000 },
    { id: 'c9d0e1f2', waktu: new Date(2026, 11, 22, 10, 45), kasir: 'kasir@biber.test', items: [{ qty: 1 }], metode: 'tunai', total: 20000 },
  ],
  pengeluaran: [{ tanggal: '2026-12-22', keterangan: 'Gas', nominal: 27900 }],
  toko: { nama: 'Biber Food & Drink', alamat: 'Jl. Merdeka 88', telepon: '0812' },
  pencetak: { nama: 'dadan', peran: 'Admin' },
  sekarang: new Date(2026, 11, 23, 9, 0),
}

describe('susunLaporan (harian)', () => {
  const lap = susunLaporan(dasar)

  it('menghitung laba bersih dan status RUGI', () => {
    expect(lap.labaBersih).toBe(-47900)
    expect(lap.status).toBe('RUGI')
  })

  it('menandai HPP dan biaya operasional sebagai pengurang', () => {
    const hpp = lap.keuangan.find(r => r.label === 'Modal barang (HPP)')
    const op = lap.keuangan.find(r => r.label === 'Biaya operasional')
    expect(hpp.potongan).toBe(true)
    expect(op.potongan).toBe(true)
  })

  it('memberi nada rugi pada laba bersih, bukan pada baris lain', () => {
    const laba = lap.keuangan.find(r => r.label === 'Laba bersih')
    expect(laba.nada).toBe('rugi')
    expect(lap.keuangan.filter(r => r.nada).length).toBe(1)
  })

  it('memisahkan metode bayar (tunai & QRIS) beserta totalnya', () => {
    const metode = Object.fromEntries(lap.metode.map(m => [m.metode, m]))
    expect(metode.Tunai.jumlah).toBe(2)
    expect(metode.Tunai.total).toBe(45000)
    expect(metode.QRIS.jumlah).toBe(1)
    expect(metode.QRIS.total).toBe(35000)
    expect(metode['Kartu Debit/Kredit']).toBeUndefined()
    expect(lap.totalMetode).toBe(80000)
  })

  it('tetap menampilkan metode kartu lama bila ada transaksi bernilai > 0', () => {
    const lapKartu = susunLaporan({
      ...dasar,
      transaksi: [
        ...dasar.transaksi,
        { id: 'd1e2f3a4', waktu: new Date(2026, 11, 22, 11, 0), kasir: 'kasir@biber.test', items: [{ qty: 1 }], metode: 'kartu', total: 15000 },
      ],
    })
    const metode = Object.fromEntries(lapKartu.metode.map(m => [m.metode, m]))
    expect(metode['Kartu Debit/Kredit']).toEqual({ metode: 'Kartu Debit/Kredit', jumlah: 1, total: 15000 })
    expect(lapKartu.totalMetode).toBe(95000)
  })

  it('mengisi identitas dan nama berkas', () => {
    expect(lap.outlet).toBe('Biber Food & Drink')
    expect(lap.judul).toBe('Laporan Keuangan Harian')
    expect(lap.namaFile).toContain('laporan-harian-biber-food-drink')
  })
})

describe('ringkasanDariTransaksi (cadangan saat rekap harian kosong)', () => {
  it('menjumlahkan omzet, HPP, item, dan jumlah transaksi', () => {
    const hasil = ringkasanDariTransaksi([
      { total: 25000, items: [{ qty: 2, hargaModal: 1000 }] },
      { total: 35000, items: [{ qty: 1, hargaModal: 2000 }] },
    ])
    expect(hasil).toEqual({ omzet: 60000, hpp: 4000, item: 3, transaksi: 2, operasional: 0 })
  })

  it('menerima operasional dari rekap yang tersisa', () => {
    const hasil = ringkasanDariTransaksi([{ total: 10000, items: [{ qty: 1, hargaModal: 500 }] }], 27900)
    expect(hasil.operasional).toBe(27900)
  })

  it('aman untuk transaksi lama tanpa items', () => {
    const hasil = ringkasanDariTransaksi([{ total: 5000 }])
    expect(hasil).toMatchObject({ omzet: 5000, hpp: 0, item: 0, transaksi: 1 })
  })
})

describe('susunLaporan status laba', () => {
  it('UNTUNG bila laba positif', () => {
    const lap = susunLaporan({
      ...dasar,
      ringkasan: [{ omzet: 100000, hpp: 10000, operasional: 0, transaksi: 1, item: 1 }],
    })
    expect(lap.labaBersih).toBe(90000)
    expect(lap.status).toBe('UNTUNG')
    expect(lap.keuangan.find(r => r.label === 'Laba bersih').nada).toBe('untung')
  })

  it('IMPAS bila laba nol', () => {
    const lap = susunLaporan({
      ...dasar,
      ringkasan: [{ omzet: 50000, hpp: 50000, operasional: 0, transaksi: 1, item: 1 }],
    })
    expect(lap.status).toBe('IMPAS')
  })
})
