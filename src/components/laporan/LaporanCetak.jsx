// Laporan siap cetak (A4 portrait) — dipakai untuk "Unduh PDF":
// browser mencetak halaman ini, pengguna memilih "Simpan sebagai PDF".
// Tidak ada library PDF: tata letak memakai HTML + CSS @media print sehingga
// teks tidak terpotong dan ukuran huruf tetap terbaca di HP/tablet.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'

const KELAS_STATUS = { UNTUNG: 'untung', IMPAS: 'impas', RUGI: 'rugi' }

const uang = n => (Number(n) || 0).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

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

  const isi = (
    <div className="cetak-lapisan" role="dialog" aria-modal="true" aria-label="Pratinjau laporan siap cetak">
      <div className="cetak-bar">
        <p>
          Pratinjau A4. Di dialog cetak pilih <b>Simpan sebagai PDF</b> (atau printer bila ada).
        </p>
        <div className="cetak-aksi">
          <button type="button" className="cetak-cetak" onClick={() => cetak(lap.namaFile)}>
            <Printer size={17} /> Cetak / Simpan PDF
          </button>
          <button type="button" className="cetak-tutup" onClick={onTutup} aria-label="Tutup pratinjau">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="cetak-gulir">
        <article className="cetak-kertas">
          <header className="cetak-kepala">
            <h1>{lap.judul}</h1>
            <p className="cetak-outlet">{lap.outlet}</p>
            {(lap.alamat || lap.telepon) && (
              <p className="cetak-kontak">
                {[lap.alamat, lap.telepon && `Telp. ${lap.telepon}`].filter(Boolean).join(' · ')}
              </p>
            )}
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
          </header>

          <section className="cetak-bagian">
            <h2>A. Ringkasan Keuangan</h2>
            <table className="cetak-tabel">
              <tbody>
                {lap.keuangan.map(r => (
                  <tr key={r.label} className={r.tebal ? 'tebal' : ''}>
                    <th scope="row">
                      {r.label}
                      {r.catatan && <small>{r.catatan}</small>}
                    </th>
                    <td className="cetak-angka">{r.nilai}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`cetak-status ${KELAS_STATUS[lap.status]}`}>
              Status: <b>{lap.status}</b>
              <span> — {lap.status === 'RUGI' ? 'biaya melebihi penjualan' : lap.status === 'IMPAS' ? 'penjualan habis untuk biaya' : 'penjualan di atas biaya'}</span>
            </p>
          </section>

          <section className="cetak-bagian">
            <h2>B. Ringkasan Metode Pembayaran</h2>
            <p className="cetak-catatan">Untuk mencocokkan uang di kasir dengan catatan aplikasi.</p>
            <table className="cetak-tabel cetak-tabel-grid">
              <thead>
                <tr>
                  <th>Metode Bayar</th>
                  <th className="cetak-angka">Jumlah Transaksi</th>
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
                    <td className="cetak-angka">{m.jumlah}</td>
                    <td className="cetak-angka">{uang(m.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th>Total</th>
                  <th className="cetak-angka">{lap.totalTransaksi}</th>
                  <th className="cetak-angka">
                    {uang(lap.totalMetode)}
                  </th>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="cetak-bagian">
            <h2>C. Rincian Biaya Operasional</h2>
            <table className="cetak-tabel cetak-tabel-grid">
              <thead>
                <tr>
                  <th className="cetak-sempit">No</th>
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
                    <td>{b.no}</td>
                    <td>{b.waktu}</td>
                    <td>{b.keterangan}</td>
                    <td className="cetak-angka">
                      {uang(b.nominal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3}>Total biaya operasional</th>
                  <th className="cetak-angka">
                    {uang(lap.totalBiaya)}
                  </th>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="cetak-bagian">
            <h2>D. Rincian Transaksi</h2>
            <p className="cetak-catatan">
              Seluruh transaksi pada periode ini ({lap.totalTransaksi} transaksi).
            </p>
            <table className="cetak-tabel cetak-tabel-grid cetak-tabel-lebar">
              <thead>
                <tr>
                  <th className="cetak-sempit">No</th>
                  <th>No. Transaksi</th>
                  <th>Waktu</th>
                  <th>Kasir</th>
                  <th className="cetak-angka">Item</th>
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
                    <td>{t.no}</td>
                    <td>{t.kode}</td>
                    <td>{t.waktu}</td>
                    <td>{t.kasir}</td>
                    <td className="cetak-angka">{t.item}</td>
                    <td>{t.metode}</td>
                    <td className="cetak-angka">{t.diskon ? uang(t.diskon) : '-'}</td>
                    <td className="cetak-angka">
                      {uang(t.total)}
                    </td>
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
