import { useState, useMemo } from 'react'
import { useRingkasan, useTransaksiTerbaru, useTransaksiPeriode, awalPeriode, jumlahRingkasan, kelompokRingkasan, formatWaktu, kodeTrx } from '../laporan'
import { ringkasanDariTransaksi } from '../laporanSusun'
import { format, persen, Stat } from '../ui'
import { labelMetode } from '../metode'
import { useToko } from '../hooks/usePengaturan'
import { LABEL_PERAN } from '../peran'
import UnduhLaporan from '../components/laporan/UnduhLaporan'
import {
  TrendingUp,
  WalletCards,
  PackageSearch,
  ReceiptText,
} from 'lucide-react'

export default function Reports({ role, namaTampil, daftarPengguna }) {
  const [periode, setPeriode] = useState('harian')
  const sekarang = new Date()
  const dari = awalPeriode(periode, sekarang)
  const ring = useRingkasan(dari)
  const terbaru = useTransaksiTerbaru(dari, 20)
  const toko = useToko()

  const total = useMemo(() => jumlahRingkasan(ring.data), [ring.data])
  // Rekap harian kosong padahal ada transaksi (data lama) -> hitung dari transaksi.
  const rekapKosong = (total.transaksi || 0) === 0 && (total.omzet || 0) === 0
  const cadangan = useTransaksiPeriode(dari, rekapKosong)
  const angka = useMemo(
    () => (rekapKosong && cadangan.data.length ? ringkasanDariTransaksi(cadangan.data, total.operasional || 0) : total),
    [rekapKosong, cadangan.data, total]
  )
  const laba = angka.omzet - angka.hpp
  const operasional = angka.operasional || 0
  const bersih = laba - operasional
  const grafik = useMemo(
    () => kelompokRingkasan(ring.data, periode, dari, sekarang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ring.data, periode]
  )

  const tgl = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  const labelPeriode = periode === 'harian' ? tgl(sekarang) : `${tgl(dari)} – ${tgl(sekarang)}`

  const maks = Math.max(...grafik.map(g => g.omzet), 0)
  const titik = kunci =>
    grafik
      .map((g, i) => {
        const x = grafik.length > 1 ? (i / (grafik.length - 1)) * 600 : 300
        const y = 200 - (maks ? (Math.max(0, g[kunci]) / maks) * 180 : 0)
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(' ')

  return (
    <section className="content">
      <div className="report-top">
        <div>
          <p className="eyebrow">PERIODE LAPORAN</p>
          <h2>{labelPeriode}</h2>
        </div>
        <div className="period">
          {[
            ['harian', 'Harian'],
            ['mingguan', 'Mingguan'],
            ['bulanan', 'Bulanan'],
            ['tahunan', 'Tahunan'],
          ].map(([k, t]) => (
            <button key={k} className={periode === k ? 'selected' : ''} onClick={() => setPeriode(k)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {ring.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat data laporan: {ring.error}</p>}
      <div className="stat-grid">
        <Stat
          icon={<WalletCards />}
          label="Total omzet"
          value={format(angka.omzet)}
          delta={`${angka.item} item · ${angka.transaksi} transaksi`}
        />
        <Stat
          icon={<PackageSearch />}
          label="Harga pokok penjualan"
          value={format(angka.hpp)}
          delta={`${persen(angka.hpp, angka.omzet)}% dari omzet`}
          tone="blue"
        />
        <Stat
          icon={<TrendingUp />}
          label="Keuntungan kotor"
          value={format(laba)}
          delta={`${persen(laba, angka.omzet)}% margin`}
          tone="purple"
        />
        <Stat
          icon={<ReceiptText />}
          label="Keuntungan bersih"
          value={format(bersih)}
          delta={`Operasional ${format(operasional)}`}
          tone="orange"
        />
      </div>
      <div className="dashboard-grid report-grid">
        <div className="card revenue">
          <div className="card-head">
            <div>
              <h3>Omzet & keuntungan</h3>
              <p>{periode === 'harian' ? 'Perbandingan per jam' : periode === 'tahunan' ? 'Perbandingan per bulan' : 'Perbandingan per hari'}</p>
            </div>
            <div className="legend">
              <span />
              <b>Omzet</b>
              <span className="profit" />
              <b>Keuntungan</b>
            </div>
          </div>
          <div className="line-chart">
            {maks === 0 ? (
              <p style={{ color: 'var(--muted)', textAlign: 'center', paddingTop: 80 }}>
                {ring.loading ? 'Memuat data...' : 'Belum ada penjualan pada periode ini'}
              </p>
            ) : (
              <svg viewBox="0 0 600 220" preserveAspectRatio="none">
                <path d={titik('omzet')} fill="none" stroke="var(--merah)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
                <path d={titik('laba')} fill="none" stroke="#5f9c78" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
          </div>
          {grafik.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', padding: '6px 4px 0' }}>
              <span>{grafik[0].label}</span>
              <span>{grafik[Math.floor((grafik.length - 1) / 2)].label}</span>
              <span>{grafik[grafik.length - 1].label}</span>
            </div>
          )}
        </div>
        <div className="card finance">
          <h3>Rincian keuangan</h3>
          {[
            ['Penjualan kotor', format(angka.omzet)],
            ['Diskon transaksi', format(0)],
            ['Harga pokok penjualan', `(${format(angka.hpp)})`],
            ['Keuntungan kotor', format(laba)],
            ['Biaya operasional', `(${format(operasional)})`],
            ['Keuntungan bersih', format(bersih)],
          ].map((r, i, semua) => (
            <div
              className={i === semua.length - 1 ? `finance-total ${bersih < 0 ? 'rugi' : bersih === 0 ? 'impas' : ''}`.trim() : ''}
              key={r[0]}
            >
              <span>{r[0]}</span>
              <b>{r[1]}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="card table-card">
        <div className="card-head">
          <div>
            <h3>Transaksi terbaru</h3>
            <p>20 transaksi terakhir pada periode terpilih</p>
          </div>
          <UnduhLaporan
            jenis={periode}
            dari={dari}
            sampai={sekarang}
            ringkasan={ring}
            toko={toko}
            pengguna={daftarPengguna?.data || []}
            pencetak={{ nama: namaTampil || '-', peran: LABEL_PERAN[role] || role || '-' }}
          />
        </div>
        <table>
          <caption className="sr-only">Transaksi terbaru pada periode laporan</caption>
          <thead>
            <tr>
              <th scope="col">NO. TRANSAKSI</th>
              <th scope="col">WAKTU</th>
              <th scope="col">KASIR</th>
              <th scope="col">ITEM</th>
              <th scope="col">METODE</th>
              <th scope="col">TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {terbaru.data.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {terbaru.loading ? 'Memuat data...' : 'Belum ada transaksi'}
                </td>
              </tr>
            )}
            {terbaru.data.map(t => (
              <tr key={t.id}>
                <td>
                  <b>{kodeTrx(t)}</b>
                </td>
                <td>{formatWaktu(t.waktu)}</td>
                <td>{t.kasir || '-'}</td>
                <td>{(t.items || []).reduce((s, i) => s + (i.qty || 0), 0)} item</td>
                <td>
                  <span className="tag">{labelMetode(t.metode)}</span>
                </td>
                <td>
                  <b>{format(t.total ?? 0)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
