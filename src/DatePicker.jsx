import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'

// Kalender popup ringan (tanpa pustaka tambahan): bahasa Indonesia, minggu
// mulai Senin, tanggal setelah hari ini dinonaktifkan, ada tombol "Hari ini".
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const awalHari = d => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const kunci = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

export default function DatePicker({ nilai, pilih, close }) {
  const hariIni = awalHari(new Date())
  const pop = useRef(null)
  const [tampil, setTampil] = useState(() => new Date(nilai.getFullYear(), nilai.getMonth(), 1))

  // Fokus pindah ke kalender saat dibuka, dan kembali ke tombol tanggal saat
  // ditutup — supaya pengguna keyboard tidak "kehilangan" posisinya.
  useEffect(() => {
    pop.current?.querySelector('.dp-sel.dipilih, .dp-sel.ini, .dp-nav')?.focus()
    return () => document.querySelector('button.date')?.focus()
  }, [])

  // Escape dan klik di luar menutup popup
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') close()
    }
    const onKlik = e => {
      if (!e.target.closest('.dp-pop') && !e.target.closest('.date')) close()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onKlik)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onKlik)
    }
  }, [close])

  const bulanIni = new Date(hariIni.getFullYear(), hariIni.getMonth(), 1)
  const bisaMundur = tampil.getFullYear() > 2000
  const bisaMaju = tampil < bulanIni

  const geser = arah => {
    const d = new Date(tampil.getFullYear(), tampil.getMonth() + arah, 1)
    if (d < bulanIni || (arah > 0 && d > bulanIni)) return
    setTampil(d)
  }

  const sel = useMemo(() => {
    const tahun = tampil.getFullYear()
    const bulan = tampil.getMonth()
    const jumlah = new Date(tahun, bulan + 1, 0).getDate()
    // getDay(): 0 = Minggu → digeser supaya Senin = 0
    const offset = (new Date(tahun, bulan, 1).getDay() + 6) % 7
    const hari = []
    for (let i = 0; i < offset; i++) hari.push(null)
    for (let t = 1; t <= jumlah; t++) hari.push(new Date(tahun, bulan, t))
    return hari
  }, [tampil])

  const ambil = d => {
    pilih(d)
    close()
  }

  return (
    <div className="dp-pop" role="dialog" aria-label="Pilih tanggal" ref={pop}>
      <div className="dp-head">
        <button type="button" className="dp-nav" onClick={() => geser(-1)} disabled={!bisaMundur} aria-label="Bulan sebelumnya">
          <ChevronLeft size={16} />
        </button>
        <b>
          {BULAN[tampil.getMonth()]} {tampil.getFullYear()}
        </b>
        <button type="button" className="dp-nav" onClick={() => geser(1)} disabled={!bisaMaju} aria-label="Bulan berikutnya">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="dp-hari" aria-hidden="true">
        {HARI.map(h => (
          <span key={h}>{h}</span>
        ))}
      </div>

      <div className="dp-grid">
        {sel.map((d, i) =>
          d ? (
            <button
              type="button"
              key={i}
              className={
                'dp-sel' +
                (kunci(d) === kunci(hariIni) ? ' ini' : '') +
                (kunci(d) === kunci(nilai) ? ' dipilih' : '')
              }
              disabled={d > hariIni}
              aria-label={`${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`}
              aria-pressed={kunci(d) === kunci(nilai)}
              aria-current={kunci(d) === kunci(hariIni) ? 'date' : undefined}
              onClick={() => ambil(d)}
            >
              {d.getDate()}
            </button>
          ) : (
            <span key={i} />
          )
        )}
      </div>

      <div className="dp-kaki">
        <button type="button" className="ghost" onClick={() => ambil(hariIni)}>
          <Check size={14} /> Hari ini
        </button>
        <button type="button" className="ghost" onClick={close}>
          Tutup
        </button>
      </div>
    </div>
  )
}
