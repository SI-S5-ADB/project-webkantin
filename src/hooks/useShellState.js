// State kecil untuk shell: jam berjalan, drawer HP, tanggal tampilan, menu profil,
// dan penjaga akses saat peran berubah. Logikanya sama dengan versi di App.jsx.
import { useEffect, useRef, useState } from 'react'
import { boleh } from '../peran'

// Jam berjalan: sapaan dan tanggal di header ikut berubah tiap menit
export function useJam() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])
  return now
}

// Drawer sidebar di HP: body tidak boleh ikut ter-scroll saat drawer terbuka,
// Escape menutup, dan drawer otomatis menutup saat pindah halaman.
export function useDrawer(view) {
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    if (!drawer) return
    const simpan = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = e => {
      if (e.key === 'Escape') setDrawer(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      document.body.style.overflow = simpan
      window.removeEventListener('keydown', escape)
    }
  }, [drawer])

  useEffect(() => {
    setDrawer(false)
  }, [view])

  return { drawer, setDrawer }
}

// Tanggal tampilan kembali ke hari ini setiap kali login/akun berganti.
export function useTanggal(user, setMenuProfil) {
  const [tanggal, setTanggal] = useState(() => new Date())
  const [pilihTanggal, setPilihTanggal] = useState(false)

  useEffect(() => {
    setTanggal(new Date())
    setPilihTanggal(false)
    setMenuProfil(false)
  }, [user?.uid])

  return { tanggal, setTanggal, pilihTanggal, setPilihTanggal }
}

// Menu profil kecil: klik di luar menutup.
export function useMenuProfil() {
  const [menuProfil, setMenuProfil] = useState(false)

  useEffect(() => {
    if (!menuProfil) return
    const tutup = e => {
      if (!e.target.closest('.profil-wrap')) setMenuProfil(false)
    }
    document.addEventListener('mousedown', tutup)
    return () => document.removeEventListener('mousedown', tutup)
  }, [menuProfil])

  return { menuProfil, setMenuProfil }
}

// View terlarang ditutup: kartu "Akses ditolak" ditampilkan, bukan di-redirect
// supaya penolakan terlihat. Redirect hanya saat peran akun berubah.
export function usePeranAkses({ role, view, setView, baru, notify }) {
  const roleAwal = useRef('')

  useEffect(() => {
    if (roleAwal.current && roleAwal.current !== role && !boleh(role, view)) setView('dashboard')
    roleAwal.current = role
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role])

  useEffect(() => {
    if (baru) notify('Akun ini belum terdaftar sebagai staf. Hubungi admin untuk persetujuan.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baru])
}

// Nama tampilan mengikuti akun yang login (sesi ditangani main.jsx)
export function useNamaTampil(user) {
  const [profilNama, setProfilNama] = useState(user?.displayName || '')

  useEffect(() => {
    setProfilNama(user?.displayName || '')
  }, [user])

  return { namaTampil: profilNama || user.email?.split('@')[0] || 'Pengguna', setProfilNama }
}

// Getar lonceng + bunyi saat pengawas notifikasi memberi sinyal (admin saja).
export function useGetarNotif(pengawas, suara) {
  const [goyang, setGoyang] = useState(false)

  useEffect(() => {
    if (!pengawas.sinyal) return
    setGoyang(true)
    suara.bunyi()
    const t = setTimeout(() => setGoyang(false), 800)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pengawas.sinyal])

  return goyang
}
