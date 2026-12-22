import { useEffect, useRef, useState } from 'react'
import { Camera, Check, Flashlight, Keyboard, ScanLine, X } from 'lucide-react'
import { Modal, pendekKode } from './ui'

// REV-007: pemindaian barcode lewat kamera (HP/tablet). Kamera belakang,
// mode beruntun: tiap kode yang dikenali dikirim ke onKode() tanpa menutup
// kamera. Pustaka deteksi dimuat saat modal dibuka: BarcodeDetector bawaan
// browser bila ada, kalau tidak @zxing/browser (impor dinamis).
const FORMAT_DETEKTOR = ['ean_13', 'code_128', 'qr_code']

const pesanKamera = err => {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Izin kamera ditolak. Izinkan akses kamera untuk situs ini di pengaturan browser, lalu coba lagi.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Kamera tidak ditemukan di perangkat ini. Pakai scanner USB atau ketik kodenya manual.'
    case 'NotReadableError':
      return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.'
    case 'AbortError':
      return 'Kamera berhenti sebelum siap. Coba lagi.'
    default:
      return 'Kamera tidak dapat dibuka: ' + (err?.message || 'kesalahan tidak dikenal')
  }
}

// Bunyi bip singkat + getar saat kode masuk keranjang.
function bunyi() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.value = 0.08
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.09)
    setTimeout(() => ctx.close().catch(() => {}), 400)
  } catch {
    // audio tidak wajib
  }
  if (navigator.vibrate) navigator.vibrate(60)
}

export default function ScanKamera({
  close,
  onKode,
  judul = 'Scan barcode dengan kamera',
  tutupSetelah = false,
}) {
  const video = useRef(null)
  const stream = useRef(null)
  const kontrol = useRef(null)
  const interval = useRef(null)
  const terakhir = useRef({ kode: '', waktu: 0 })

  const [status, setStatus] = useState('Menyiapkan kamera...')
  const [galat, setGalat] = useState('')
  const [kodeTerakhir, setKodeTerakhir] = useState('')
  const [pesanKode, setPesanKode] = useState('')
  const [torch, setTorch] = useState(false)
  const [bisaTorch, setBisaTorch] = useState(false)
  const [manual, setManual] = useState('')
  const [metode, setMetode] = useState('')

  // Terima satu kode: satu kode sama diabaikan 1 detik supaya tidak dobel.
  const terima = kode => {
    const bersih = String(kode || '').trim()
    if (!bersih) return
    const sekarang = Date.now()
    if (terakhir.current.kode === bersih && sekarang - terakhir.current.waktu < 1000) return
    terakhir.current = { kode: bersih, waktu: sekarang }

    // QRIS pembayaran (payload diawali "000201") bukan kode barang.
    if (bersih.startsWith('000201')) {
      setKodeTerakhir('')
      setPesanKode('Ini QR pembayaran, bukan kode barang.')
      return
    }

    const dikenali = onKode(bersih)
    setKodeTerakhir(bersih)
    if (dikenali) {
      setPesanKode('')
      bunyi()
      if (tutupSetelah) close()
    } else {
      setPesanKode(`Barcode ${pendekKode(bersih)} tidak ditemukan. Coba barcode lain, atau ketik kodenya manual di bawah.`)
    }
  }

  // Kamera + loop deteksi
  useEffect(() => {
    let batal = false

    const mulai = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setGalat('Perangkat/browser ini tidak mendukung akses kamera. Pakai scanner USB atau ketik kodenya manual.')
        setStatus('')
        return
      }
      try {
        stream.current = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
      } catch (err) {
        if (batal) return
        setGalat(pesanKamera(err))
        setStatus('')
        return
      }
      if (batal) {
        stream.current?.getTracks().forEach(t => t.stop())
        return
      }
      if (video.current) {
        video.current.srcObject = stream.current
        await video.current.play().catch(() => {})
      }

      // Senter bila perangkat mendukung
      const track = stream.current.getVideoTracks()[0]
      const cap = track?.getCapabilities?.() || {}
      if (cap.torch) setBisaTorch(true)

      setStatus('Arahkan kamera ke barcode atau QR...')

      if ('BarcodeDetector' in window) {
        setMetode('BarcodeDetector')
        let det
        try {
          det = new window.BarcodeDetector({ formats: FORMAT_DETEKTOR })
        } catch {
          det = new window.BarcodeDetector()
        }
        interval.current = setInterval(async () => {
          if (!video.current || batal) return
          try {
            const hasil = await det.detect(video.current)
            if (hasil.length) terima(hasil[0].rawValue)
          } catch {
            // frame belum siap
          }
        }, 300)
        return
      }

      // Cadangan: @zxing/browser (dimuat hanya saat kamera benar-benar dipakai)
      setMetode('ZXing')
      try {
        const [zb, zl] = await Promise.all([import('@zxing/browser'), import('@zxing/library')])
        if (batal) return
        const hints = new Map()
        hints.set(zl.DecodeHintType.POSSIBLE_FORMATS, [
          zl.BarcodeFormat.EAN_13,
          zl.BarcodeFormat.CODE_128,
          zl.BarcodeFormat.QR_CODE,
        ])
        const reader = new zb.BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 250 })
        kontrol.current = await reader.decodeFromVideoElement(video.current, hasil => {
          if (hasil) terima(hasil.getText())
        })
      } catch (err) {
        if (batal) return
        setGalat('Pustaka pemindai gagal dimuat: ' + (err?.message || 'tidak dikenal') + '. Ketik kodenya manual di bawah.')
      }
    }

    mulai()

    return () => {
      batal = true
      clearInterval(interval.current)
      kontrol.current?.stop?.()
      stream.current?.getTracks().forEach(t => t.stop())
      stream.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ubahTorch = async () => {
    const track = stream.current?.getVideoTracks?.()[0]
    if (!track) return
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch }] })
      setTorch(v => !v)
    } catch {
      setBisaTorch(false)
    }
  }

  const kirimManual = e => {
    e.preventDefault()
    const kode = manual.trim()
    if (kode) terima(kode)
  }

  return (
    <Modal title={judul} close={close} className="scan-back">
      <div className="scan-body">
        {/* Stage bergulir: video + pesan. Tombol & input manual di bawahnya
            selalu terlihat walau pesan panjang. */}
        <div className="scan-stage">
          <div className="scan-video">
            <video ref={video} playsInline muted />
            {!status && !galat && <div className="scan-placeholder">Kamera belum aktif</div>}
          </div>

          {status && <p className="scan-status">{status}</p>}
          {galat && <p className="scan-alert">{galat}</p>}
          {pesanKode && <p className="scan-alert">{pesanKode}</p>}
          {kodeTerakhir && !pesanKode && (
            <p className="scan-ok">
              <Check size={15} /> {pendekKode(kodeTerakhir)} masuk keranjang
            </p>
          )}
        </div>

        <div className="scan-tools">
          {bisaTorch && (
            <button type="button" className="ghost" onClick={ubahTorch}>
              <Flashlight size={15} /> {torch ? 'Matikan senter' : 'Senter'}
            </button>
          )}
          {metode && (
            <span className="scan-note">
              <Camera size={13} /> Mesin: {metode}
            </span>
          )}
          <button type="button" className="ghost scan-done" onClick={close}>
            <X size={15} /> Selesai
          </button>
        </div>

        <form className="scan-manual" onSubmit={kirimManual}>
          <label className="scan-manual-label">
            <Keyboard size={14} /> Input manual
            <input
              value={manual}
              onChange={e => setManual(e.target.value)}
              placeholder="Ketik kode lalu Enter"
              inputMode="numeric"
            />
          </label>
          <button type="submit" className="primary">
            <ScanLine size={15} /> Masukkan
          </button>
        </form>

        <p className="modal-note">
          Format yang dikenali: EAN-13, Code 128, QR. Barcode yang sama diabaikan 1 detik setelah terbaca supaya
          tidak masuk dua kali.
        </p>
      </div>
    </Modal>
  )
}
