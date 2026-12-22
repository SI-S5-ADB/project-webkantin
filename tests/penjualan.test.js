// Uji penyimpanan penjualan: metode bayar ikut tersimpan, non-tunai dibayar
// pas, dan stok kurang membatalkan transaksi. Firestore di-mock.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const tx = {
  get: vi.fn(async () => ({ exists: () => true, data: () => ({ stok: 10 }) })),
  set: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => ({})),
  doc: vi.fn((_db, nama, id) => ({ nama, id })),
  runTransaction: vi.fn(async (_db, fn) => fn(tx)),
  increment: vi.fn(v => ({ naik: v })),
  serverTimestamp: vi.fn(() => ({ waktu: 'server' })),
  setDoc: vi.fn(),
}))
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { email: 'kasir@biber.test' } }) }))
vi.mock('../src/db', () => ({ db: {} }))

import { simpanPenjualan } from '../src/stokService'

const keranjang = [{ id: 'kopi', nama: 'Kopi', qty: 2, hargaJual: 8000, hargaModal: 3000 }]

const transaksiTersimpan = () =>
  tx.set.mock.calls.map(([, data]) => data).find(d => d && typeof d.metode === 'string')

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('navigator', { onLine: true })
})

describe('simpanPenjualan', () => {
  it('menyimpan metode tunai beserta kembalian', async () => {
    await simpanPenjualan(keranjang, 20000, 'tunai')
    const trx = transaksiTersimpan()
    expect(trx.metode).toBe('tunai')
    expect(trx.total).toBe(16000)
    expect(trx.bayar).toBe(20000)
    expect(trx.kembalian).toBe(4000)
  })

  it('menyimpan metode QRIS dengan pembayaran pas', async () => {
    await simpanPenjualan(keranjang, 0, 'qris')
    const trx = transaksiTersimpan()
    expect(trx.metode).toBe('qris')
    expect(trx.bayar).toBe(16000)
    expect(trx.kembalian).toBe(0)
  })

  it('metode tak dikenal jatuh ke tunai', async () => {
    await simpanPenjualan(keranjang, 16000, 'bitcoin')
    expect(transaksiTersimpan().metode).toBe('tunai')
  })

  it('mengurangi stok sebesar qty', async () => {
    await simpanPenjualan(keranjang, 16000, 'tunai')
    const kurangi = tx.update.mock.calls.some(
      ([ref, data]) => ref?.id === 'kopi' && data?.stok?.naik === -2
    )
    expect(kurangi).toBe(true)
  })

  it('menolak bila stok tidak cukup', async () => {
    tx.get.mockResolvedValueOnce({ exists: () => true, data: () => ({ stok: 1 }) })
    await expect(simpanPenjualan(keranjang, 16000, 'tunai')).rejects.toThrow(/Stok Kopi tidak cukup/)
    expect(transaksiTersimpan()).toBeUndefined()
  })

  it('menolak saat offline', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    await expect(simpanPenjualan(keranjang, 16000, 'tunai')).rejects.toThrow(/Tidak ada koneksi internet/)
  })
})
