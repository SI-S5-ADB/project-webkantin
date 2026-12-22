// Pita status koneksi: kasir harus tahu kapan aplikasi sedang offline, karena
// transaksi baru ditolak sampai internet kembali (lihat stokService.tulis).
import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function PitaOffline() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)

  useEffect(() => {
    const turun = () => setOffline(true)
    const naik = () => setOffline(false)
    window.addEventListener('offline', turun)
    window.addEventListener('online', naik)
    return () => {
      window.removeEventListener('offline', turun)
      window.removeEventListener('online', naik)
    }
  }, [])

  if (!offline) return null
  return (
    <div className="pita-offline" role="status">
      <WifiOff size={15} />
      Offline — katalog & laporan dari cache, transaksi baru menunggu koneksi.
    </div>
  )
}
