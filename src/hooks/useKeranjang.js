// Keranjang Kasir: tambah/kurangi qty mengikuti stok, total, dan penyimpanan
// transaksi lewat stokService (serverTimestamp tetap di sana).
import { useCallback, useMemo, useState } from 'react'
import { simpanPenjualan } from '../stokService'
import { barangAktif } from '../barang'

export function useKeranjang({ setProducts, notify }) {
  const [cart, setCart] = useState([])

  const addCart = useCallback(p => {
    if (!barangAktif(p)) return notify('Barang sudah dinonaktifkan')
    const stock = p.stock ?? p.stok ?? 0
    if (stock <= 0) return notify('Stok barang sudah habis')
    setCart(c => {
      const found = c.find(x => x.id === p.id)
      return found
        ? c.map(x => (x.id === p.id ? { ...x, qty: Math.min(x.qty + 1, stock) } : x))
        : [...c, { ...p, qty: 1 }]
    })
  }, [notify])

  const changeQty = useCallback(
    (id, amount) =>
      setCart(c =>
        c.map(x => {
          if (x.id !== id) return x
          const stock = x.stock ?? x.stok ?? 0
          return { ...x, qty: Math.max(1, Math.min(stock, x.qty + amount)) }
        })
      ),
    []
  )

  const total = useMemo(() => cart.reduce((s, x) => s + (x.sell ?? x.hargaJual ?? 0) * x.qty, 0), [cart])

  // Mengembalikan data struk bila transaksi tersimpan, atau false bila gagal.
  const complete = useCallback(async (paid, metode = 'tunai') => {
    if (!cart.length) {
      notify('Pilih barang terlebih dahulu')
      return false
    }
    let struk
    try {
      struk = await simpanPenjualan(cart, paid, metode)
    } catch (err) {
      console.error('Gagal menyimpan transaksi:', err)
      notify('Gagal menyimpan transaksi: ' + err.message)
      return false
    }
    setProducts(ps =>
      ps.map(p => {
        const x = cart.find(i => i.id === p.id)
        if (!x) return p
        const currentStock = p.stock ?? p.stok ?? 0
        const updated = Math.max(0, currentStock - x.qty)
        return { ...p, stock: updated, stok: updated }
      })
    )
    setCart([])
    notify('Transaksi berhasil disimpan dan stok diperbarui')
    return struk
  }, [cart, notify, setProducts])

  return { cart, setCart, addCart, changeQty, total, complete }
}
