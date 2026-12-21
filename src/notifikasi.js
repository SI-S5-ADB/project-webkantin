// Isi lonceng notifikasi header.
// Stok menipis/habis dihitung dari daftar produk yang sudah dimuat App;
// akun menunggu memakai daftar users yang sudah dimuat (khusus admin).
// Hanya barang masuk yang belum diproses perlu query sendiri, dibatasi 50
// dokumen dan tanpa index tambahan (filter `diproses == false`).

import { useCallback, useEffect, useState } from 'react'
import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import { db } from './firebase'

const stokDari = p => p.stock ?? p.stok ?? 0
const minDari = p => p.min ?? p.batasMinimal ?? 0

// Ringkasan stok: jumlah habis + daftar teratas yang perlu diperhatikan.
export function ringkasanStok(products) {
  const habis = products.filter(p => stokDari(p) <= 0)
  const menipis = products.filter(p => stokDari(p) > 0 && stokDari(p) <= minDari(p))
  const teratas = [...habis, ...menipis]
    .sort((a, b) => stokDari(a) - stokDari(b))
    .slice(0, 5)
    .map(p => ({
      id: p.id,
      nama: p.name || p.nama || p.id,
      stok: stokDari(p),
      min: minDari(p),
      unit: p.unit || 'pcs',
    }))
  return { habis: habis.length, menipis: menipis.length, teratas, ada: habis.length + menipis.length > 0 }
}

// Barang masuk (pergerakanStok) yang belum ditandai diproses.
// Dokumen lama tidak punya field `diproses`, jadi tidak ikut terhitung.
export function useBarangMasukMenunggu(aktif) {
  const [state, setState] = useState({ data: [], loading: false, error: '' })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    if (!aktif || !db) return
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      try {
        const snap = await getDocs(
          query(collection(db, 'pergerakanStok'), where('diproses', '==', false), limit(50))
        )
        if (batal) return
        const data = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.waktu?.seconds || 0) - (a.waktu?.seconds || 0))
        setState({ data, loading: false, error: '' })
      } catch (err) {
        console.error('Gagal memuat barang masuk:', err)
        if (!batal) setState({ data: [], loading: false, error: err.message })
      }
    })()
    return () => {
      batal = true
    }
  }, [aktif, versi])

  return { ...state, muatUlang: useCallback(() => setVersi(v => v + 1), []) }
}
