// Uji perubahan status barang: nonaktifkan/aktifkan hanya menulis field aktif
// pada dokumen yang sama (tidak menghapus, tidak membuat dokumen baru).
import { beforeEach, describe, expect, it, vi } from 'vitest'

const tx = {
  get: vi.fn(async () => ({ exists: () => true, data: () => ({ nama: 'ASTOR', stok: 3 }) })),
  set: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => ({})),
  doc: vi.fn((_db, nama, id) => ({ nama, id })),
  runTransaction: vi.fn(async (_db, fn) => fn(tx)),
  increment: vi.fn(v => ({ naik: v })),
  serverTimestamp: vi.fn(() => 'server'),
  setDoc: vi.fn(),
}))
vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: { email: 'operator@biber.test' } }) }))
vi.mock('../src/db', () => ({ db: {} }))
vi.mock('../src/firebase', () => ({ auth: { currentUser: { email: 'operator@biber.test' } } }))

import { setBarangAktif } from '../src/stokService'

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('navigator', { onLine: true })
})

describe('setBarangAktif', () => {
  it('menonaktifkan tanpa menghapus dokumen', async () => {
    await setBarangAktif('SKU-001', false)
    expect(tx.delete).not.toHaveBeenCalled()
    expect(tx.set).not.toHaveBeenCalled()
    const [ref, data] = tx.update.mock.calls[0]
    expect(ref).toEqual({ nama: 'barang', id: 'SKU-001' })
    expect(data).toMatchObject({ aktif: false })
    expect(data.updatedAt).toBe('server')
  })

  it('mengaktifkan kembali barang yang sama', async () => {
    await setBarangAktif('SKU-001', true)
    expect(tx.update.mock.calls[0][1]).toMatchObject({ aktif: true })
  })

  it('menolak bila barang tidak ditemukan', async () => {
    tx.get.mockResolvedValueOnce({ exists: () => false, data: () => ({}) })
    await expect(setBarangAktif('SKU-404', false)).rejects.toThrow(/Barang tidak ditemukan/)
  })
})
