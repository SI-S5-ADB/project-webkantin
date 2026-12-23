import { useMemo } from 'react'
import { useRingkasan, useTransaksiTerbaru, awalPeriode, kunciTanggal, kelompokRingkasan, produkTerlaris, ringkas, waktuRelatif, kodeTrx } from '../laporan'
import { format, Foto, Stat, dibanding } from '../ui'
import { hanyaAktif } from '../barang'
import {
  ChevronDown,
  TrendingUp,
  WalletCards,
  PackageSearch,
  AlertTriangle,
  ReceiptText,
} from 'lucide-react'

export default function Dashboard({ products, setView, tanggal }) {
  // Tanggal terpilih dari header hanya menggeser jendela tampilan (7 hari
  // hingga tanggal itu). Data disaring di klien supaya tidak perlu indeks baru.
  const hari = tanggal || new Date()
  const sampai = kunciTanggal(hari)
  const dari = useMemo(() => awalPeriode('mingguan', hari), [sampai])
  const ring = useRingkasan(dari)
  const terbaru = useTransaksiTerbaru(dari, 20)
  const low = useMemo(
    () =>
      hanyaAktif(products).filter(p => (p.stock ?? p.stok ?? 0) <= (p.min ?? p.batasMinimal ?? 0)),
    [products]
  )

  const data = useMemo(() => ring.data.filter(d => d.tanggal <= sampai), [ring.data, sampai])
  const harian = useMemo(() => kelompokRingkasan(data, 'mingguan', dari), [data, dari])
  const hariIni = harian[harian.length - 1] || { omzet: 0, laba: 0 }
  const kemarin = harian[harian.length - 2] || { omzet: 0, laba: 0 }
  const dok = data.find(d => d.tanggal === sampai) || {}
  const terlaris = useMemo(() => produkTerlaris(data, 4), [data])
  const trx = useMemo(
    () => terbaru.data.filter(x => x.waktu && kunciTanggal(x.waktu) <= sampai),
    [terbaru.data, sampai]
  )

  const lihatHariIni = sampai === kunciTanggal(new Date())
  const labelHari = lihatHariIni
    ? 'hari ini'
    : hari.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })

  const total7 = harian.reduce((s, h) => s + h.omzet, 0)
  const skala = Math.max(...harian.map(h => h.omzet), 0) || 300000
  const namaHari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  return (
    <section className="content">
      {ring.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat data laporan: {ring.error}</p>}
      <div className="stat-grid">
        <Stat icon={<WalletCards />} label={`Omzet ${labelHari}`} value={format(hariIni.omzet)} delta={dibanding(hariIni.omzet, kemarin.omzet)} />
        <Stat
          icon={<TrendingUp />}
          label={`Keuntungan ${labelHari}`}
          value={format(hariIni.laba)}
          delta={dibanding(hariIni.laba, kemarin.laba)}
          tone="purple"
        />
        <Stat
          icon={<ReceiptText />}
          label={`Transaksi ${labelHari}`}
          value={`${dok.transaksi || 0} transaksi`}
          delta={`${dok.item || 0} item terjual`}
          tone="blue"
        />
        <Stat
          icon={<PackageSearch />}
          label="Stok menipis"
          value={`${low.length} barang`}
          delta="Perlu diperiksa"
          tone="orange"
        />
      </div>
      <div className="dashboard-grid">
        <div className="card revenue">
          <div className="card-head">
            <div>
              <h3>Ringkasan penjualan</h3>
              <p>{lihatHariIni ? 'Performa penjualan 7 hari terakhir' : `7 hari hingga ${labelHari}`}</p>
            </div>
            <button>
              Minggu ini <ChevronDown size={15} />
            </button>
          </div>
          <div className="chart">
            <div className="axis">
              {[skala, (skala * 2) / 3, skala / 3, 0].map((v, i) => (
                <span key={i}>{ringkas(v)}</span>
              ))}
            </div>
            <div className="bars">
              {harian.map((h, i) => (
                <div className="barcol" key={i} title={`${h.label}: ${format(h.omzet)}`}>
                  <div
                    style={{ height: Math.max((h.omzet / skala) * 100, h.omzet > 0 ? 3 : 0) + '%' }}
                    className={i === harian.length - 1 ? 'hot' : ''}
                  />
                  <small>{namaHari[h.tgl.getDay()]}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-total">
            <b>{format(total7)}</b>
            <span>Total 7 hari terakhir</span>
          </div>
        </div>
        <div className="card popular">
          <div className="card-head">
            <div>
              <h3>Produk terlaris</h3>
              <p>Berdasarkan jumlah terjual (7 hari)</p>
            </div>
          </div>
          {terlaris.length === 0 && <p style={{ color: 'var(--muted)', padding: 12 }}>Belum ada penjualan</p>}
          {terlaris.map((x, i) => {
            const p = products.find(q => q.id === x.kode)
            return (
              <div className="rank" key={x.kode}>
                <strong>{i + 1}</strong>
                <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p?.color || 'var(--merah-lembut)' }}>
                  <Foto id={x.kode} icon={p?.icon || '🍱'} nama={x.nama} />
                </div>
                <div>
                  <b>{x.nama}</b>
                  <span>{x.qty} terjual</span>
                </div>
                <em>{format(x.omzet)}</em>
              </div>
            )
          })}
        </div>
      </div>
      <div className="bottom-grid">
        <div className="card low-stock">
          <div className="card-head">
            <div>
              <h3>
                Stok perlu perhatian <span>{low.length}</span>
              </h3>
              <p>Barang di bawah batas minimum</p>
            </div>
            <button className="link" onClick={() => setView('opname')}>
              Kelola stok
            </button>
          </div>
          {low.map(p => (
            <div className="low-item" key={p.id}>
              <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
              </div>
              <b>{p.name || p.nama}</b>
              <span>
                Sisa <strong>{p.stock ?? p.stok ?? 0} {p.unit || 'pcs'}</strong> · Min.{' '}
                {p.min ?? p.batasMinimal ?? 0}
              </span>
              <AlertTriangle size={19} />
            </div>
          ))}
        </div>
        <div className="card activity">
          <h3>Aktivitas {lihatHariIni ? 'terbaru' : `hingga ${labelHari}`}</h3>
          {trx.length === 0 && <p style={{ color: 'var(--muted)' }}>Belum ada aktivitas</p>}
          {trx.slice(0, 3).map(t => (
            <div className="activity-row" key={t.id}>
              <div className="activity-icon i0">✓</div>
              <div>
                <b>
                  Transaksi {kodeTrx(t)} berhasil · {format(t.total ?? 0)}
                </b>
                <span>{waktuRelatif(t.waktu)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
