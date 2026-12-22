// Daftar menu sidebar + sapaan & inisial (dipakai shell dan komponen header/sidebar).
import {
  LayoutDashboard,
  ShoppingBag,
  PackagePlus,
  ClipboardCheck,
  BarChart3,
  Boxes,
  WalletCards,
  UsersRound,
} from 'lucide-react'

export const nav = [
  { id: 'dashboard', text: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', text: 'Kasir / Transaksi', icon: ShoppingBag },
  { id: 'products', text: 'Data Barang', icon: Boxes },
  { id: 'incoming', text: 'Barang Masuk', icon: PackagePlus },
  { id: 'opname', text: 'Stok Opname', icon: ClipboardCheck },
  { id: 'expenses', text: 'Biaya Operasional', icon: WalletCards },
  { id: 'reports', text: 'Laporan Keuangan', icon: BarChart3 },
  { id: 'users', text: 'Pengguna', icon: UsersRound },
]

export const sapaan = d => {
  const h = d.getHours()
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

export const inisial = nama =>
  nama
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '?'
