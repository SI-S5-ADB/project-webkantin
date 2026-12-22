import { useCallback, useEffect, useRef, useState } from 'react'

// Suara notifikasi di dalam aplikasi (tanpa server, tanpa pustaka).
// - Berkas kecil: public/sound/notif.wav (±15 KB, 0,36 detik).
// - Browser modern memblokir audio sebelum ada interaksi: audio "dibuka" pada
//   sentuhan/klik pertama dengan memutar berkas dalam keadaan muted.
// - Pilihan bisu disimpan perangkat di localStorage.
const KUNCI_BISU = 'biber.suara.bisu'
const JEDA_MINIMAL = 30000 // maksimal satu bunyi per 30 detik

export function useSuara() {
  const audio = useRef(null)
  const terakhir = useRef(0)
  const [aktif, setAktif] = useState(false)
  const [bisu, setBisu] = useState(() => {
    try {
      return localStorage.getItem(KUNCI_BISU) === '1'
    } catch {
      return false
    }
  })

  // Buka izin audio pada interaksi pertama (klik/sentuh/tombol keyboard).
  const aktifkan = useCallback(async () => {
    try {
      if (!audio.current) {
        audio.current = new Audio('/sound/notif.wav')
        audio.current.preload = 'auto'
        audio.current.volume = 0.4
      }
      audio.current.muted = true
      await audio.current.play()
      audio.current.pause()
      audio.current.currentTime = 0
      audio.current.muted = false
      setAktif(true)
    } catch {
      // masih diblokir; ajakan di menu lonceng tetap tampil
    }
  }, [])

  useEffect(() => {
    const sekali = () => {
      aktifkan()
    }
    window.addEventListener('pointerdown', sekali, { once: true })
    window.addEventListener('keydown', sekali, { once: true })
    return () => {
      window.removeEventListener('pointerdown', sekali)
      window.removeEventListener('keydown', sekali)
    }
  }, [aktifkan])

  const ubahBisu = useCallback(() => {
    setBisu(v => {
      const baru = !v
      try {
        localStorage.setItem(KUNCI_BISU, baru ? '1' : '0')
      } catch {
        // localStorage bisa diblokir; abaikan
      }
      return baru
    })
  }, [])

  // Bunyikan bila: audio sudah aktif, tidak dibisukan, dan lewat 30 detik.
  const bunyi = useCallback(() => {
    if (bisu || !aktif || !audio.current) return false
    if (Date.now() - terakhir.current < JEDA_MINIMAL) return false
    terakhir.current = Date.now()
    try {
      audio.current.currentTime = 0
      audio.current.play().catch(() => {})
    } catch {
      return false
    }
    return true
  }, [aktif, bisu])

  return { aktif, bisu, aktifkan, ubahBisu, bunyi }
}
