// Ambil riwayat transaksi satu hari (getDocs + limit 200, hanya baca, tanpa HPP).
// Batas atas dan bawah memakai field tunggal `waktu`, jadi tidak butuh indeks komposit.
import { useCallback, useEffect, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { db } from '../db'
import { BATAS_RIWAYAT, bersihkanTransaksi, rentangHari } from '../riwayat'

export function useRiwayat(tanggal, aktif = true) {
  const [state, setState] = useState({ data: [], loading: true, error: '', terbatas: false })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    let batal = false
    if (!aktif) {
      setState({ data: [], loading: false, error: '', terbatas: false })
      return
    }
    const rentang = rentangHari(tanggal)
    if (!rentang) {
      setState({ data: [], loading: false, error: 'Tanggal tidak valid', terbatas: false })
      return
    }
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      if (!db) {
        if (!batal) setState({ data: [], loading: false, error: 'Firebase belum terkonfigurasi', terbatas: false })
        return
      }
      try {
        const snap = await getDocs(
          query(
            collection(db, 'transaksi'),
            where('waktu', '>=', Timestamp.fromDate(rentang.mulai)),
            where('waktu', '<', Timestamp.fromDate(rentang.akhir)),
            orderBy('waktu', 'desc'),
            limit(BATAS_RIWAYAT)
          )
        )
        if (!batal) {
          const data = snap.docs.map(d => bersihkanTransaksi(d.id, d.data()))
          setState({
            data,
            loading: false,
            error: '',
            terbatas: snap.docs.length >= BATAS_RIWAYAT,
          })
        }
      } catch (err) {
        console.error('Gagal memuat riwayat transaksi:', err)
        if (!batal) setState({ data: [], loading: false, error: err.message, terbatas: false })
      }
    })()
    return () => {
      batal = true
    }
  }, [tanggal, aktif, versi])

  const muatUlang = useCallback(() => setVersi(v => v + 1), [])
  return { ...state, muatUlang }
}
