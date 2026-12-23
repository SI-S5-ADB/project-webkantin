// Isi lonceng notifikasi header.
// Stok menipis/habis dihitung dari daftar produk yang sudah dimuat App;
// akun menunggu memakai daftar users yang sudah dimuat (khusus admin).
// Hanya barang masuk yang belum diproses perlu query sendiri, dibatasi 50
// dokumen dan tanpa index tambahan (filter `diproses == false`).

import { useCallback, useEffect, useRef, useState } from 'react'
import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import { db } from './db'
import { hanyaAktif } from './barang'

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

// Pengawas perubahan untuk suara notifikasi (khusus admin).
// Snapshot pertama hanya jadi acuan; bunyi hanya saat barang MELINTASI batas
// menipis (stok di atas minimum → di bawah/sama dengan minimum) atau saat ada
// akun baru berstatus "menunggu". Tidak ada query baru: memakai data yang sudah
// dimuat App (produk + daftar pengguna).
const MENUNGGU_ROLE = 'menunggu'

export function usePengawasNotif({ aktif, products, pengguna }) {
  const acuanStok = useRef(null)
  const acuanAkun = useRef(null)
  const [sorotan, setSorotan] = useState([]) // daftar teks peringatan baru
  const [dibaca, setDibaca] = useState(true)
  const [sinyal, setSinyal] = useState(0) // bertambah tiap ada pemicu

  const tambah = (teks, jenis) => {
    setSorotan(s => [{ id: jenis + '-' + Date.now() + '-' + s.length, teks, jenis, waktu: new Date() }, ...s].slice(0, 5))
    setDibaca(false)
    setSinyal(v => v + 1)
  }

  // Pemicu 1: barang melintasi batas minimum (menipis/habis).
  useEffect(() => {
    if (!aktif || products.length === 0) return
    const peta = new Map()
    // Barang nonaktif tidak dipantau: kalau stoknya menipis, itu bukan tugas kasir.
    hanyaAktif(products).forEach(p =>
      peta.set(p.id, { nama: p.name || p.nama || p.id, stok: stokDari(p), min: minDari(p) })
    )

    if (!acuanStok.current) {
      acuanStok.current = peta // snapshot pertama = acuan, tidak berbunyi
      return
    }

    const habis = []
    const menipis = []
    peta.forEach((baru, id) => {
      const lama = acuanStok.current.get(id)
      if (!lama) return // barang baru tidak dianggap melintasi batas
      if (lama.stok > lama.min && baru.stok <= lama.min) {
        if (baru.stok <= 0) habis.push(baru.nama)
        else menipis.push(baru.nama)
      }
    })
    acuanStok.current = peta

    if (habis.length) tambah(`${habis.length} barang baru habis`, 'habis')
    if (menipis.length) tambah(`${menipis.length} barang baru menipis`, 'menipis')
  }, [products, aktif])

  // Pemicu 2: akun baru dengan peran "menunggu".
  useEffect(() => {
    if (!aktif) return
    const sekarang = new Set(
      (pengguna?.data || []).filter(u => (u.role || MENUNGGU_ROLE) === MENUNGGU_ROLE).map(u => u.id)
    )
    if (!acuanAkun.current) {
      acuanAkun.current = sekarang
      return
    }
    const baru = [...sekarang].filter(id => !acuanAkun.current.has(id))
    acuanAkun.current = sekarang
    if (baru.length) tambah(`${baru.length} akun baru menunggu persetujuan`, 'akun')
  }, [pengguna?.data, aktif])

  // Panel tetap menampilkan daftar selama dibuka; daftar dibersihkan saat panel
  // ditutup supaya titik merah tidak menyala terus.
  return {
    sorotan,
    belumDibaca: sorotan.length > 0 && !dibaca,
    sinyal,
    tandaiDibaca: () => setDibaca(true),
    bersihkan: () => {
      setSorotan([])
      setDibaca(true)
    },
  }
}
