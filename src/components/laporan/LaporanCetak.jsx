// Laporan siap cetak (A4 portrait) — dipakai untuk "Unduh PDF":
// browser mencetak halaman ini, pengguna memilih "Simpan sebagai PDF".
// Tidak ada library PDF: tata letak memakai HTML + CSS @media print sehingga
// teks tidak terpotong dan ukuran huruf tetap terbaca di HP/tablet.
//
// Logo diubah ke data URL (base64) sebelum dicetak supaya tidak pernah gagal
// dimuat saat renderer cetak berjalan (kotak kosong di PDF).
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'

// Logo lebar lebih pas di header (150×76), logo persegi jadi cadangan.
const KANDIDAT_LOGO = ['/img/logo-biber-wide.jpg', '/img/logo-biber.jpg']

const KELAS_STATUS = { UNTUNG: 'untung', IMPAS: 'impas', RUGI: 'rugi' }

const uang = n => (Number(n) || 0).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

const nilaiBaris = r => (r.potongan ? `-${r.nilai}` : r.nilai)

const KETERANGAN_STATUS = {
  RUGI: 'biaya melebihi penjualan',
  IMPAS: 'penjualan habis untuk biaya',
  UNTUNG: 'penjualan di atas biaya',
}

const blobKeDataUrl = blob =>
  new Promise((selesai, gagal) => {
    const baca = new FileReader()
    baca.onload = () => selesai(String(baca.result))
    baca.onerror = gagal
    baca.readAsDataURL(blob)
  })

function cetak(namaFile) {
  const judulAsli = document.title
  // Chrome/Edge memakai judul dokumen sebagai nama berkas PDF.
  document.title = namaFile
  const pulih = () => {
    document.title = judulAsli
    window.removeEventListener('afterprint', pulih)
  }
  window.addEventListener('afterprint', pulih)
  window.print()
  setTimeout(pulih, 120000)
}

export default function LaporanCetak({ lap, onTutup }) {
  const [logo, setLogo] = useState('')
  const [logoGagal, setLogoGagal] = useState(false)
  const logoSrc = useRef('')
  const panel = useRef(null)

  // Pratinjau adalah dialog: fokus pindah ke dalamnya saat dibuka dan kembali
  // ke tombol "Unduh PDF" saat ditutup.
  useEffect(() => {
    const asal = document.activeElement
    panel.current?.querySelector('.cetak-cetak')?.focus()
    return () => asal?.focus?.()
  }, [])

  // Tab berputar di dalam dialog selama pratinjau terbuka.
  const jebakFokus = e => {
    if (e.key !== 'Tab') return
    const fokus = panel.current?.querySelectorAll('button, [href], input, select, textarea')
    if (!fokus || !fokus.length) return
    const pertama = fokus[0]
    const terakhir = fokus[fokus.length - 1]
    if (e.shiftKey && document.activeElement === pertama) {
      e.preventDefault()
      terakhir.focus()
    } else if (!e.shiftKey && document.activeElement === terakhir) {
      e.preventDefault()
      pertama.focus()
    }
  }

  useEffect(() => {
    const asal = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = e => e.key === 'Escape' && onTutup()
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = asal
      window.removeEventListener('keydown', esc)
    }
  }, [onTutup])

  // Ambil logo dari aset aplikasi lalu tanam sebagai base64: tidak ada request
  // jaringan yang bisa gagal saat dialog cetak membuka renderer PDF.
  useEffect(() => {
    let batal = false
    const muat = async () => {
      for (const url of KANDIDAT_LOGO) {
        try {
          const res = await fetch(url, { cache: 'force-cache' })
          if (!res.ok) continue
          const data = await blobKeDataUrl(await res.blob())
          if (batal) return
          logoSrc.current = url
          setLogo(data)
          return
        } catch {
          // coba kandidat berikutnya
        }
      }
      if (!batal) setLogoGagal(true)
    }
    muat()
    return () => {
      batal = true
    }
  }, [])

  // Tunggu gambar benar-benar ter-decode sebelum dialog cetak dibuka.
  const siapkanCetak = async () => {
    const img = document.querySelector('.cetak-logo')
    if (img && !img.complete) await new Promise(r => (img.onload = img.onerror = r))
    if (img && img.decode) {
      try {
        await img.decode()
      } catch {
        // biarkan: logo tetap tampil atau diganti teks outlet
      }
    }
    cetak(lap.namaFile)
  }

  const isi = (
    <div
      className="cetak-lapisan"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau laporan siap cetak"
      ref={panel}
      onKeyDown={jebakFokus}
    >
      <div className="cetak-bar">
        <p>
          Pratinjau A4. Di dialog cetak pilih <b>Simpan sebagai PDF</b> (atau printer bila ada).
        </p>
        <div className="cetak-aksi">
          <button type="button" className="cetak-cetak" onClick={siapkanCetak}>
            <Printer size={17} /> Cetak / Simpan PDF
          </button>
          <button type="button" className="cetak-tutup" onClick={onTutup} aria-label="Tutup pratinjau">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="cetak-gulir">
        <article className="cetak-kertas">
          {/* div, bukan <header>: elemen header global aplikasi punya tinggi 64px
              dan judul ber-ellipsis yang memotong judul laporan. */}
          <div className="cetak-kepala">
            <div className="cetak-outlet-blok">
              {logo && !logoGagal && (
                <img
                  className="cetak-logo"
                  src={logo}
                  alt={`Logo ${lap.outlet}`}
                  onError={() => setLogoGagal(true)}
                />
              )}
              <div className="cetak-identitas">
                <p className="cetak-outlet">{lap.outlet}</p>
                {lap.alamat && <p className="cetak-kontak">{lap.alamat}</p>}
                {lap.telepon && <p className="cetak-kontak">Telp. {lap.telepon}</p>}
              </div>
            </div>

            <div className="cetak-judul-blok">
              <h1>{lap.judul}</h1>
              <dl className="cetak-meta">
                <div>
                  <dt>Periode</dt>
                  <dd>
                    {lap.hari ? `${lap.hari}, ` : ''}
                    {lap.periode}
                  </dd>
                </div>
                <div>
                  <dt>Dicetak</dt>
                  <dd>{lap.dicetak}</dd>
                </div>
                <div>
                  <dt>Oleh</dt>
                  <dd>
                    {lap.pencetak} ({lap.pencetakPeran})
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <section className="cetak-bagian cetak-bagian-padat">
            <h2>A. Ringkasan Keuangan</h2>
            <table className="cetak-tabel cetak-tabel-ringkas">
              <tbody>
                {lap.keuangan.map(r => (
                  <tr key={r.label} className={r.tebal ? 'tebal' : ''}>
                    <th scope="row">
                      {r.label}
                      {r.catatan && <small>{r.catatan}</small>}
                    </th>
                    <td className={`cetak-angka ${r.nada ? `cetak-nada-${r.nada}` : ''}`.trim()}>
                      {nilaiBaris(r)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`cetak-status ${KELAS_STATUS[lap.status]}`}>
              Status: <b>{lap.status}</b>
              <span> — {KETERANGAN_STATUS[lap.status]}</span>
            </p>
          </section>

          <section className="cetak-bagian cetak-bagian-padat">
            <h2>B. Ringkasan Metode Pembayaran</h2>
            <p className="cetak-catatan">Untuk mencocokkan uang di kasir dengan catatan aplikasi.</p>
            <table className="cetak-tabel cetak-tabel-grid">
              <thead>
                <tr>
                  <th>Metode Bayar</th>
                  <th className="cetak-tengah">Jumlah Transaksi</th>
                  <th className="cetak-angka">Total Uang Masuk</th>
                </tr>
              </thead>
              <tbody>
                {lap.metode.length === 0 && (
                  <tr>
                    <td colSpan={3} className="cetak-kosong">
                      Tidak ada transaksi pada periode ini
                    </td>
                  </tr>
                )}
                {lap.metode.map(m => (
                  <tr key={m.metode}>
                    <td>{m.metode}</td>
                    <td className="cetak-tengah">{m.jumlah}</td>
                    <td className="cetak-angka">{uang(m.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th className="cetak-tengah">{lap.totalTransaksi}</th>
                  <th className="cetak-angka">{uang(lap.totalMetode)}</th>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="cetak-bagian cetak-bagian-padat">
            <h2>C. Rincian Biaya Operasional</h2>
            <table className="cetak-tabel cetak-tabel-grid">
              <thead>
                <tr>
                  <th className="cetak-no">No</th>
                  <th>Waktu</th>
                  <th>Kategori / Keterangan</th>
                  <th className="cetak-angka">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {lap.biaya.length === 0 && (
                  <tr>
                    <td colSpan={4} className="cetak-kosong">
                      Tidak ada biaya operasional
                    </td>
                  </tr>
                )}
                {lap.biaya.map(b => (
                  <tr key={b.no}>
                    <td className="cetak-no">{b.no}</td>
                    <td>{b.waktu}</td>
                    <td>{b.keterangan}</td>
                    <td className="cetak-angka">{uang(b.nominal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Total biaya operasional</th>
                  <th className="cetak-angka">{uang(lap.totalBiaya)}</th>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="cetak-bagian cetak-bagian-transaksi">
            <h2>D. Rincian Transaksi</h2>
            <p className="cetak-catatan">
              Seluruh transaksi pada periode ini ({lap.totalTransaksi} transaksi).
            </p>
            <table className="cetak-tabel cetak-tabel-grid cetak-tabel-lebar">
              <thead>
                <tr>
                  <th className="cetak-no">No</th>
                  <th>No. Transaksi</th>
                  <th>Waktu</th>
                  <th>Kasir</th>
                  <th className="cetak-tengah">Item</th>
                  <th>Metode</th>
                  <th className="cetak-angka">Diskon</th>
                  <th className="cetak-angka">Total Bayar</th>
                </tr>
              </thead>
              <tbody>
                {lap.transaksi.length === 0 && (
                  <tr>
                    <td colSpan={8} className="cetak-kosong">
                      Tidak ada transaksi pada periode ini
                    </td>
                  </tr>
                )}
                {lap.transaksi.map(t => (
                  <tr key={t.no}>
                    <td className="cetak-no">{t.no}</td>
                    <td>{t.kode}</td>
                    <td>{t.waktu}</td>
                    <td>{t.kasir}</td>
                    <td className="cetak-tengah">{t.item}</td>
                    <td>{t.metode}</td>
                    <td className="cetak-angka">{t.diskon ? uang(t.diskon) : '-'}</td>
                    <td className="cetak-angka">{uang(t.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <footer className="cetak-kaki">
            Laporan dibuat otomatis oleh aplikasi POS {lap.outlet}. Angka diambil dari transaksi yang
            tersimpan di database, bukan perkiraan.
          </footer>
        </article>
      </div>
    </div>
  )

  return createPortal(isi, document.body)
}
