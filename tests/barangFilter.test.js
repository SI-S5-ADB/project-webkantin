// Uji aturan barang aktif: data lama tanpa field aktif tetap dianggap aktif,
// hanya false yang menyembunyikan barang dari Kasir/notifikasi.
import { describe, expect, it } from 'vitest'
import { barangAktif, hanyaAktif } from '../src/barang'

describe('barangAktif', () => {
  it('data lama tanpa field aktif = aktif', () => {
    expect(barangAktif({ id: 'A' })).toBe(true)
    expect(barangAktif({ aktif: undefined })).toBe(true)
  })

  it('aktif:true = aktif, aktif:false = nonaktif', () => {
    expect(barangAktif({ aktif: true })).toBe(true)
    expect(barangAktif({ aktif: false })).toBe(false)
  })

  it('aman untuk nilai kosong', () => {
    expect(barangAktif(null)).toBe(true)
  })
})

describe('hanyaAktif', () => {
  it('menyaring barang nonaktif tanpa mengubah urutan', () => {
    const daftar = [
      { id: 'A', aktif: true },
      { id: 'B', aktif: false },
      { id: 'C' },
      { id: 'D', aktif: false },
    ]
    expect(hanyaAktif(daftar).map(p => p.id)).toEqual(['A', 'C'])
  })

  it('tidak memodifikasi daftar asli', () => {
    const daftar = [{ id: 'A', aktif: false }, { id: 'B' }]
    hanyaAktif(daftar)
    expect(daftar).toHaveLength(2)
  })
})
