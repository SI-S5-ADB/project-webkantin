// Uji label metode bayar: satu sumber untuk kasir, layar, PDF, dan Excel.
import { describe, expect, it } from 'vitest'
import { METODE_BAYAR, labelMetode } from '../src/metode'

describe('labelMetode', () => {
  it('mengubah kode metode menjadi label yang dibaca manusia', () => {
    expect(labelMetode('qris')).toBe('QRIS')
    expect(labelMetode('transfer')).toBe('Transfer Bank')
    expect(labelMetode('kartu')).toBe('Kartu Debit/Kredit')
    expect(labelMetode('tunai')).toBe('Tunai')
  })

  it('memakai Tunai untuk data lama tanpa metode', () => {
    expect(labelMetode(undefined)).toBe('Tunai')
    expect(labelMetode('')).toBe('Tunai')
  })

  it('tidak menelan nilai tak dikenal', () => {
    expect(labelMetode('ewallet')).toBe('ewallet')
  })

  it('daftar metode yang boleh disimpan tetap empat', () => {
    expect(METODE_BAYAR).toEqual(['tunai', 'qris', 'transfer', 'kartu'])
  })
})
