// Dua pilihan unduh laporan: PDF siap cetak (pratinjau A4 lalu "Simpan sebagai PDF")
// dan Excel .xlsx (3 sheet, angka bisa di-SUM). Data periode diambil saat tombol
// ditekan supaya membuka halaman Laporan tetap ringan.
import { useState } from 'react'
import { FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { ambilDataPeriode, susunLaporan } from '../../laporanSusun'
import { unduhExcel } from '../../laporanExcel'
import LaporanCetak from './LaporanCetak'

export default function UnduhLaporan({ jenis, dari, sampai, ringkasan, toko, pengguna, pencetak }) {
  const [sibuk, setSibuk] = useState('')
  const [galat, setGalat] = useState('')
  const [pratinjau, setPratinjau] = useState(null)

  const siapkan = async () => {
    const { transaksi, pengeluaran } = await ambilDataPeriode(dari)
    return susunLaporan({
      jenis,
      dari,
      sampai,
      ringkasan: ringkasan.data || [],
      transaksi,
      pengeluaran,
      toko: toko.data || {},
      pengguna: pengguna || [],
      pencetak,
    })
  }

  const jalankan = async (mode) => {
    if (sibuk) return
    setGalat('')
    setSibuk(mode)
    try {
      const lap = await siapkan()
      if (mode === 'pdf') setPratinjau(lap)
      else unduhExcel(lap)
    } catch (err) {
      console.error('Gagal menyiapkan laporan:', err)
      setGalat('Laporan gagal disiapkan. Periksa koneksi internet lalu coba lagi.')
    } finally {
      setSibuk('')
    }
  }

  return (
    <div className="unduh">
      <button
        type="button"
        className="unduh-tombol utama"
        onClick={() => jalankan('pdf')}
        disabled={!!sibuk}
        aria-busy={sibuk === 'pdf'}
      >
        {sibuk === 'pdf' ? <Loader2 size={17} className="unduh-putar" /> : <Printer size={17} />}
        {sibuk === 'pdf' ? 'Menyiapkan…' : 'Unduh PDF'}
      </button>
      <button
        type="button"
        className="unduh-tombol"
        onClick={() => jalankan('excel')}
        disabled={!!sibuk}
        aria-busy={sibuk === 'excel'}
      >
        {sibuk === 'excel' ? <Loader2 size={17} className="unduh-putar" /> : <FileSpreadsheet size={17} />}
        {sibuk === 'excel' ? 'Menyiapkan…' : 'Excel'}
      </button>
      {galat && (
        <p className="unduh-galat" role="alert">
          {galat}
        </p>
      )}
      {pratinjau && <LaporanCetak lap={pratinjau} onTutup={() => setPratinjau(null)} />}
    </div>
  )
}
