// Struk setelah pembayaran: tampil di layar, bisa dicetak (kertas 58/80 mm) dan
// dibagikan/disalin sebagai teks. Komponen ini juga dipakai ulang oleh riwayat
// transaksi nanti — cukup kirim objek `trx`.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, Share2, X } from 'lucide-react'
import { strukTeks, tanggalStruk, namaToko, pageCss } from '../struk'
import { labelMetode } from '../metode'

const rp = n => 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0))
const jam = d =>
  d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '-'

export default function Struk({ trx, toko = {}, onTutup, salinan = false }) {
  const [lebar, setLebar] = useState('58')
  const [info, setInfo] = useState('')
  const panel = useRef(null)
  const t = toko || {}

  // Fokus masuk ke dialog saat dibuka, kembali ke pemicu saat ditutup.
  useEffect(() => {
    const asal = document.activeElement
    panel.current?.querySelector('.struk-cetak')?.focus()
    return () => asal?.focus?.()
  }, [])

  useEffect(() => {
    const esc = e => e.key === 'Escape' && onTutup()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onTutup])

  const cetak = () => {
    // Ukuran kertas struk disuntik saat mencetak, menimpa @page A4 milik
    // laporan; dibersihkan lagi setelah dialog cetak ditutup.
    const gaya = document.createElement('style')
    gaya.id = 'struk-page'
    gaya.textContent = pageCss(lebar)
    document.head.appendChild(gaya)
    const bersih = () => {
      gaya.remove()
      window.removeEventListener('afterprint', bersih)
    }
    window.addEventListener('afterprint', bersih)
    window.print()
    setTimeout(bersih, 120000)
  }

  const bagikan = async () => {
    const teks = strukTeks({ toko: t, trx, lebar: lebar === '58' ? 32 : 42, salinan })
    try {
      if (navigator.share) {
        await navigator.share({ title: `Struk ${namaToko(t)}`, text: teks })
        return
      }
      await navigator.clipboard.writeText(teks)
      setInfo('Teks struk disalin — tempel ke WhatsApp atau catatan.')
    } catch (err) {
      // Pengguna menutup dialog share atau clipboard diblokir browser.
      if (err?.name !== 'AbortError') setInfo('Gagal membagikan: ' + (err?.message || 'tidak didukung'))
    }
  }

  const isi = (
    <div className="struk-lapisan" role="dialog" aria-modal="true" aria-label={salinan ? 'Salinan struk transaksi' : 'Struk transaksi'} ref={panel}>
      <div className="struk-bar">
        <p>
          {salinan
            ? 'Salinan struk transaksi. Cetak atau bagikan sebagai teks.'
            : 'Transaksi tersimpan. Cetak struk atau bagikan sebagai teks.'}{' '}
          {info && <b role="status">{info}</b>}
        </p>
        <div className="struk-aksi">
          <div className="struk-lebar" role="group" aria-label="Lebar kertas struk">
            {['58', '80'].map(mm => (
              <button
                key={mm}
                type="button"
                className={lebar === mm ? 'dipilih' : ''}
                aria-pressed={lebar === mm}
                onClick={() => setLebar(mm)}
              >
                {mm} mm
              </button>
            ))}
          </div>
          <button type="button" className="struk-cetak" onClick={cetak}>
            <Printer size={17} /> Cetak
          </button>
          <button type="button" className="struk-bagikan" onClick={bagikan}>
            <Share2 size={17} /> Bagikan / Salin
          </button>
          <button type="button" className="struk-tutup" onClick={onTutup} aria-label="Tutup struk">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="struk-gulir">
        <article className="struk-kertas" data-lebar={lebar}>
          {t.tampilkanLogo !== false && (
            <img className="struk-logo" src="/img/logo-biber.jpg" alt="" width="56" height="56" />
          )}
          <h2 className="struk-toko">{namaToko(t)}</h2>
          {t.alamat && <p className="struk-kecil">{t.alamat}</p>}
          {t.telepon && <p className="struk-kecil">Telp. {t.telepon}</p>}
          {salinan && <p className="struk-kecil struk-terima">*** SALINAN ***</p>}
          <p className="struk-garis" aria-hidden="true" />
          <p className="struk-kecil">
            {tanggalStruk(trx.waktu)} · {jam(trx.waktu)}
          </p>
          <p className="struk-kecil">Kasir: {trx.kasir || '-'}</p>
          {trx.id && <p className="struk-kecil">No: #{String(trx.id).slice(0, 8).toUpperCase()}</p>}
          <p className="struk-garis" aria-hidden="true" />

          <ul className="struk-item">
            {(trx.items || []).map((i, idx) => (
              <li key={idx}>
                <span>{i.nama || i.name}</span>
                <span className="struk-qty">
                  {i.qty} × {rp(i.hargaJual)}
                </span>
                <span className="struk-sub">{rp((i.hargaJual || 0) * (i.qty || 0))}</span>
              </li>
            ))}
          </ul>

          <p className="struk-garis" aria-hidden="true" />
          <p className="struk-baris">
            <span>Total</span>
            <b>{rp(trx.total)}</b>
          </p>
          <p className="struk-baris">
            <span>Bayar ({labelMetode(trx.metode)})</span>
            <b>{rp(trx.bayar)}</b>
          </p>
          {Number(trx.kembalian) > 0 && (
            <p className="struk-baris">
              <span>Kembalian</span>
              <b>{rp(trx.kembalian)}</b>
            </p>
          )}
          <p className="struk-garis" aria-hidden="true" />
          {t.strukFooter && <p className="struk-kecil struk-footer">{t.strukFooter}</p>}
          <p className="struk-kecil struk-terima">Terima kasih</p>
        </article>
      </div>
    </div>
  )

  return createPortal(isi, document.body)
}
