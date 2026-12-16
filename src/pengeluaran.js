// Pengeluaran operasional (REV-003): bensin, biaya ke pasar, dan biaya lain
// di luar HPP. Tersimpan di pengeluaran/{id} dan ikut menambah field
// `operasional` pada ringkasanHarian/{tanggal} lewat stokService.

import { useEffect, useState } from 'react'
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from './firebase'
import { kunciTanggal } from './laporan'

// Daftar pengeluaran sejak tanggal `dari` (urut tanggal terbaru)
export function usePengeluaran(dari) {
  const [state, setState] = useState({ data: [], loading: true, error: '' })
  const [versi, setVersi] = useState(0)
  const kunci = dari.getTime()

  useEffect(() => {
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      if (!db) {
        setState({ data: [], loading: false, error: 'Firebase belum terkonfigurasi' })
        return
      }
      try {
        const snap = await getDocs(
          query(
            collection(db, 'pengeluaran'),
            where('tanggal', '>=', kunciTanggal(dari)),
            orderBy('tanggal', 'desc')
          )
        )
        if (!batal) {
          setState({ data: snap.docs.map(d => ({ id: d.id, ...d.data() })), loading: false, error: '' })
        }
      } catch (err) {
        console.error('Gagal memuat pengeluaran:', err)
        if (!batal) setState({ data: [], loading: false, error: err.message })
      }
    })()
    return () => {
      batal = true
    }
  }, [kunci, versi])

  return { ...state, versi, muatUlang: () => setVersi(v => v + 1) }
}

export const totalPengeluaran = list => list.reduce((s, x) => s + (x.nominal || 0), 0)
