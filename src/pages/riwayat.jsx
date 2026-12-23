// Riwayat Transaksi (hanya baca, khusus admin & operator): filter satu hari
// dengan batas atas + limit 200, tombol Muat ulang, dan salinan struk tanpa HPP.
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, History, ReceiptText, RefreshCw, Search } from 'lucide-react'
import { boleh } from '../peran'
import { kodeTrx, kunciTanggal } from '../laporan'
import { labelMetode } from '../metode'
import {
  BATAS_RIWAYAT,
  formatJam,
  geserTanggal,
  hitungRingkasanRiwayat,
  rentangHari,
  ringkasItem,
  saringRiwayat,
} from '../riwayat'
import { useRiwayat } from '../hooks/useRiwayat'
import { useToko } from '../hooks/usePengaturan'
import Struk from '../components/Struk'
import { format } from '../ui'

export default function Riwayat({ role }) {
  const diizinkan = boleh(role, 'riwayat')
  const hariIni = kunciTanggal(new Date())
  const [tanggal, setTanggal] = useState(hariIni)
  const [cari, setCari] = useState('')
  const [terpilih, setTerpilih] = useState(null)

  const riwayat = useRiwayat(tanggal, diizinkan)
  const toko = useToko()

  const hasil = useMemo(() => saringRiwayat(riwayat.data, cari), [riwayat.data, cari])
  const ringkas = useMemo(() => hitungRingkasanRiwayat(hasil), [hasil])

  const labelTanggal = useMemo(() => {
    const r = rentangHari(tanggal)
    if (!r) return tanggal
    return r.mulai.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }, [tanggal])

  const pilihTanggal = nilai => {
    if (!rentangHari(nilai)) return
    setTanggal(nilai > hariIni ? hariIni : nilai)
  }

  const mundur = () => pilihTanggal(geserTanggal(tanggal, -1))
  const maju = () => pilihTanggal(geserTanggal(tanggal, 1))

  if (!diizinkan) return null

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <History />
        </div>
        <div>
          <h2>Riwayat transaksi</h2>
          <p>Daftar penjualan per hari (hanya baca). Klik Struk untuk melihat atau mencetak salinan.</p>
        </div>
        <button
          type="button"
          className="ghost right"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          onClick={riwayat.muatUlang}
          disabled={riwayat.loading}
        >
          <RefreshCw size={15} /> {riwayat.loading ? 'Memuat...' : 'Muat ulang'}
        </button>
      </div>

      <div className="page-actions" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="ghost" onClick={mundur} aria-label="Hari sebelumnya">
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            aria-label="Pilih tanggal transaksi"
            value={tanggal}
            max={hariIni}
            onChange={e => pilihTanggal(e.target.value)}
            style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '8px 10px', background: '#fff' }}
          />
          <button
            type="button"
            className="ghost"
            onClick={maju}
            disabled={tanggal >= hariIni}
            aria-label="Hari berikutnya"
          >
            <ChevronRight size={16} />
          </button>
          {tanggal !== hariIni && (
            <button type="button" className="ghost" onClick={() => setTanggal(hariIni)}>
              Hari ini
            </button>
          )}
        </div>
        <div className="search wide">
          <Search size={18} />
          <input
            placeholder="Cari no. transaksi, kasir, metode, atau item"
            value={cari}
            onChange={e => setCari(e.target.value)}
          />
        </div>
      </div>

      {riwayat.error && (
        <p style={{ color: 'var(--peringatan)', margin: '0 0 12px' }}>
          Gagal memuat riwayat transaksi: {riwayat.error}
        </p>
      )}

      <div className="card table-card">
        <div className="card-head">
          <div>
            <h3>{labelTanggal}</h3>
            <p>
              {ringkas.jumlah} transaksi · {ringkas.item} item · penjualan {format(ringkas.omzet)}
              {cari.trim() && ` (disaring dari ${riwayat.data.length})`}
            </p>
            {riwayat.terbatas && (
              <p style={{ color: 'var(--peringatan)', marginTop: 4 }}>
                Menampilkan {BATAS_RIWAYAT} transaksi terbaru pada tanggal ini.
              </p>
            )}
          </div>
        </div>

        <table>
          <caption className="sr-only">Daftar riwayat transaksi pada {labelTanggal}</caption>
          <thead>
            <tr>
              <th scope="col">NO. TRX</th>
              <th scope="col">JAM</th>
              <th scope="col">KASIR</th>
              <th scope="col">ITEM</th>
              <th scope="col">METODE</th>
              <th scope="col">TOTAL</th>
              <th scope="col"></th>
            </tr>
          </thead>
          <tbody>
            {hasil.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {riwayat.loading
                    ? 'Memuat riwayat transaksi...'
                    : cari.trim()
                      ? 'Tidak ada transaksi yang cocok dengan pencarian'
                      : 'Tidak ada transaksi pada tanggal ini'}
                </td>
              </tr>
            )}
            {hasil.map(t => {
              const jmlItem = (t.items || []).reduce((s, i) => s + (i.qty || 0), 0)
              return (
                <tr key={t.id}>
                  <td>
                    <b>{kodeTrx(t)}</b>
                  </td>
                  <td>{formatJam(t.waktu)}</td>
                  <td>{t.kasir || '-'}</td>
                  <td>
                    <b>{jmlItem} item</b>
                    <span style={{ display: 'block', fontSize: 10, color: 'var(--muted)' }}>
                      {ringkasItem(t.items)}
                    </span>
                  </td>
                  <td>
                    <span className="tag">{labelMetode(t.metode)}</span>
                  </td>
                  <td>
                    <b>{format(t.total)}</b>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="ghost"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      onClick={() => setTerpilih(t)}
                      aria-label={`Lihat salinan struk ${kodeTrx(t)}`}
                    >
                      <ReceiptText size={14} /> Struk
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {terpilih && (
        <Struk trx={terpilih} toko={toko.data} salinan onTutup={() => setTerpilih(null)} />
      )}
    </section>
  )
}
