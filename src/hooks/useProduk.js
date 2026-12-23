// Data produk dari Firestore: satu listener pada query yang sama dengan versi
// sebelumnya (collection 'barang', orderBy 'nama'), plus normalisasi field yang
// dipakai seluruh halaman. Nama field Firestore tidak diubah.
import { useEffect, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../db'
import { getCategoryMeta } from '../kategori'

export function useProduk(user) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setProducts([])
      return
    }
    if (!db) {
      setLoading(false)
      return
    }
    const henti = onSnapshot(
      query(collection(db, 'barang'), orderBy('nama')),
      snap => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        const formatted = data.map(item => {
          const meta = getCategoryMeta(item.kategori || item.category)
          return {
            ...item,
            name: item.nama || item.name || '',
            category: item.kategori || item.category || 'Lainnya',
            buy: item.hargaModal ?? item.buy ?? 0,
            sell: item.hargaJual ?? item.sell ?? 0,
            stock: item.stok ?? item.stock ?? 0,
            min: item.batasMinimal ?? item.min ?? 0,
            aktif: item.aktif !== false,
            unit: item.unit || 'pcs',
            barcode: item.barcode || '',
            color: item.color || meta.color,
            icon: item.icon || meta.icon,
          }
        })
        setProducts(formatted)
        setLoading(false)
      },
      err => {
        console.error('Error fetching barang from Firestore:', err)
        setLoading(false)
      }
    )
    return () => henti()
  }, [user])

  return { products, setProducts, loading }
}
