// Uji teks struk: identitas toko, item, total, metode, footer, dan lebar baris.
import { describe, expect, it } from 'vitest'
import { strukTeks, namaToko, tanggalStruk, pageCss } from '../src/struk'

const toko = {
  nama: 'Biber Food & Drink',
  alamat: 'Jl. Merdeka 88',
  telepon: '0812-3456-7890',
  strukFooter: 'Barang yang sudah dibeli tidak dapat ditukar',
  tampilkanLogo: true,
}

const trx = {
  id: 'abcdef123456',
  waktu: new Date(2026, 11, 23, 9, 5, 0),
  kasir: 'kasir@gmail.com',
  metode: 'qris',
  total: 7500,
  bayar: 7500,
  kembalian: 0,
  items: [
    { nama: 'ASTOR Mini', qty: 2, hargaJual: 2500 },
    { nama: 'Teh Manis', qty: 1, hargaJual: 2500 },
  ],
}

describe('strukTeks', () => {
  const teks = strukTeks({ toko, trx })

  it('memuat identitas toko dan kontak', () => {
    expect(teks).toContain('Biber Food & Drink')
    expect(teks).toContain('Jl. Merdeka 88')
    expect(teks).toContain('Telp. 0812-3456-7890')
  })

  it('memuat waktu, kasir, dan nomor transaksi', () => {
    expect(teks).toContain('23/12/2026')
    expect(teks).toContain('Kasir: kasir@gmail.com')
    expect(teks).toContain('#ABCDEF12')
  })

  it('menulis tiap item dengan qty, harga, dan subtotal', () => {
    expect(teks).toContain('ASTOR Mini')
    expect(teks).toContain('2 x Rp 2.500')
    expect(teks).toContain('Rp 5.000')
  })

  it('memakai label metode yang dibaca manusia', () => {
    expect(teks).toContain('Bayar (QRIS)')
  })

  it('tidak menulis kembalian bila nol', () => {
    expect(teks).not.toContain('Kembalian')
  })

  it('menulis kembalian bila ada', () => {
    const t = strukTeks({ toko, trx: { ...trx, bayar: 10000, kembalian: 2500 } })
    expect(t).toContain('Kembalian')
    expect(t).toContain('Rp 2.500')
  })

  it('menutup dengan footer toko dan ucapan terima kasih', () => {
    expect(teks).toContain('Barang yang sudah dibeli tidak dapat ditukar')
    expect(teks.trim().endsWith('Terima kasih')).toBe(true)
  })

  it('baris nominal tidak melebihi lebar kertas', () => {
    const baris = strukTeks({ toko, trx, lebar: 42 }).split('\n')
    const barisNominal = baris.filter(b => b.startsWith('Total') || b.startsWith('Bayar'))
    barisNominal.forEach(b => expect(b.length).toBeLessThanOrEqual(42))
  })
})

describe('identitas struk', () => {
  it('memakai nama bawaan bila pengaturan toko kosong', () => {
    expect(namaToko({})).toBe('Biber Food & Drink')
  })

  it('tanggal kosong tetap aman', () => {
    expect(tanggalStruk(null)).toBe('-')
  })
})

describe('pageCss (ukuran kertas struk)', () => {
  it('58 mm dengan margin 2 mm', () => {
    expect(pageCss('58')).toBe('@page{size:58mm auto;margin:2mm}')
  })

  it('80 mm dengan margin 3 mm', () => {
    expect(pageCss('80')).toBe('@page{size:80mm auto;margin:3mm}')
  })

  it('nilai tak dikenal jatuh ke 58 mm', () => {
    expect(pageCss(undefined)).toBe('@page{size:58mm auto;margin:2mm}')
  })
})
