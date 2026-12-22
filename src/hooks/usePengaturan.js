// Pengaturan toko dari dokumen pengaturan/toko (dibaca semua peran yang login).
import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../db'

export function useToko() {
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!db) {
      setLoading(false)
      return
    }
    const henti = onSnapshot(
      doc(db, 'pengaturan', 'toko'),
      snap => {
        setData(snap.exists() ? snap.data() : {})
        setLoading(false)
      },
      err => {
        console.error('Gagal memuat pengaturan toko:', err)
        setError(err.message)
        setLoading(false)
      }
    )
    return () => henti()
  }, [])

  return { data, loading, error }
}
