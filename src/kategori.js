// Kategori barang: daftar bawaan + kategori tambahan yang disimpan di
// pengaturan/kategori, supaya semua perangkat memakai daftar yang sama.
// Kategori tak dikenal tetap ditampilkan dengan ikon dan warna bawaan.

import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'

export const KATEGORI_BAWAAN = [
  'Makanan',
  'Minuman',
  'Snack',
  'Gorengan',
  'Jajanan Pasar',
  'Beku',
  'Olahan',
  'Sales',
  'Lainnya',
]

export const MAKS_KATEGORI = 24

export function getCategoryMeta(cat) {
  switch (cat) {
    case 'Makanan':
      return { color: '#f8bd49', icon: '🍜' }
    case 'Minuman':
      return { color: '#ff8f65', icon: '🧋' }
    case 'Gorengan':
      return { color: '#eea374', icon: '🍢' }
    case 'Snack':
      return { color: '#e9cc9b', icon: '🥨' }
    case 'Jajanan Pasar':
      return { color: '#ce7152', icon: '🍡' }
    case 'Beku':
      return { color: '#9dd9e6', icon: '🧊' }
    case 'Olahan':
      return { color: '#805a48', icon: '🍲' }
    case 'Sales':
      return { color: '#c9a2e0', icon: '🏷️' }
    default:
      return { color: '#d68c55', icon: '🍱' }
  }
}

// Nama kategori baru: dipangkas, tidak boleh kosong, tidak kembar
// (tanpa membedakan huruf besar-kecil), dan dibatasi panjangnya.
export function validasiKategori(nama, daftar) {
  const bersih = String(nama || '').trim()
  if (!bersih) return 'Nama kategori tidak boleh kosong'
  if (bersih.length > MAKS_KATEGORI) return `Nama kategori maksimal ${MAKS_KATEGORI} karakter`
  if (daftar.some(k => k.toLowerCase() === bersih.toLowerCase())) return `Kategori ${bersih} sudah ada`
  return ''
}

// Daftar kategori yang dipakai form barang (bawaan + tambahan dari Firestore)
export function useKategori() {
  const [daftar, setDaftar] = useState(KATEGORI_BAWAAN)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!db) return
    let batal = false
    getDoc(doc(db, 'pengaturan', 'kategori'))
      .then(snap => {
        if (batal) return
        const gabung = [...KATEGORI_BAWAAN]
        for (const k of snap.exists() ? snap.data().daftar || [] : []) {
          const nama = String(k || '').trim()
          if (nama && !gabung.some(x => x.toLowerCase() === nama.toLowerCase())) gabung.push(nama)
        }
        setDaftar(gabung)
      })
      .catch(err => {
        console.error('Gagal memuat kategori:', err)
        if (!batal) setError(err.message)
      })
    return () => {
      batal = true
    }
  }, [])

  const tambahLokal = nama => setDaftar(d => (d.some(k => k.toLowerCase() === nama.toLowerCase()) ? d : [...d, nama]))

  return { daftar, error, tambahLokal }
}
