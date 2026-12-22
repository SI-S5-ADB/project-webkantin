// Peran akun & matriks hak akses (REV-001).
// Peran disimpan di users/{uid} (role, nama, email) dan dipakai juga oleh
// Firestore Rules, jadi tampilan aplikasi dan aturan server memakai sumber
// yang sama. Akun yang mendaftar sendiri berstatus "menunggu" sampai admin
// menyetujui dan memilih perannya lewat menu Pengguna.

import { useCallback, useEffect, useState } from 'react'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { db } from './db'
import { daftarkanPengguna } from './stokService'

// Peran yang boleh dipakai setelah disetujui admin.
export const PERAN = ['operator', 'kasir', 'admin']

// Akun baru: belum punya akses apa pun sampai admin memilih peran.
export const MENUNGGU = 'menunggu'

export const LABEL_PERAN = {
  operator: 'Operator',
  kasir: 'Kasir',
  admin: 'Admin',
  menunggu: 'Menunggu',
}

// Menu yang boleh dibuka tiap peran. Dipakai untuk menyembunyikan menu DAN
// memblokir view terlarang (bukan hanya menyembunyikan tombol).
// "menunggu" sengaja tidak punya menu: hanya halaman tunggu persetujuan.
export const IZIN_MENU = {
  operator: ['dashboard', 'pos', 'products', 'incoming', 'opname', 'expenses', 'pengaturan'],
  kasir: ['dashboard', 'pos', 'pengaturan'],
  admin: ['dashboard', 'pos', 'products', 'incoming', 'opname', 'expenses', 'reports', 'users', 'pengaturan'],
  menunggu: [],
}

export const boleh = (role, menu) => (IZIN_MENU[role] || []).includes(menu)

// Peran tak dikenal / kosong diperlakukan sebagai "menunggu" (hak paling kecil),
// bukan operator, supaya data lama yang rusak tidak membuka akses.
const peranSah = v => (PERAN.includes(v) ? v : MENUNGGU)

// Peran akun yang sedang login. Kalau dokumen users/{uid} belum ada, dibuat
// otomatis dengan peran "menunggu" supaya akun tidak mendapat akses diam-diam.
export function usePeran(user) {
  const [state, setState] = useState({ role: MENUNGGU, loading: true, error: '', baru: false, nama: '' })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    if (!user || !db) return
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (snap.exists()) {
          if (!batal) setState({ role: peranSah(snap.data().role), loading: false, error: '', baru: false, nama: snap.data().nama || '' })
          return
        }
        await daftarkanPengguna({
          uid: user.uid,
          email: user.email || '',
          nama: user.displayName || (user.email || '').split('@')[0],
        })
        if (!batal) setState({ role: MENUNGGU, loading: false, error: '', baru: true, nama: user.displayName || (user.email || '').split('@')[0] })
      } catch (err) {
        console.error('Gagal memuat peran akun:', err)
        if (!batal) setState({ role: MENUNGGU, loading: false, error: err.message, baru: false, nama: '' })
      }
    })()
    return () => {
      batal = true
    }
  }, [user, versi])

  return { ...state, muatUlang: useCallback(() => setVersi(v => v + 1), []) }
}

// Daftar akun (users) untuk halaman Pengguna, hanya dimuat saat dibutuhkan
export function useDaftarPengguna(aktif) {
  const [state, setState] = useState({ data: [], loading: false, error: '' })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    if (!aktif || !db) return
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    const henti = onSnapshot(
      collection(db, 'users'),
      snap => {
        if (batal) return
        setState({ data: snap.docs.map(d => ({ id: d.id, ...d.data() })), loading: false, error: '' })
      },
      err => {
        console.error('Gagal memuat daftar pengguna:', err)
        if (!batal) setState({ data: [], loading: false, error: err.message })
      }
    )
    return () => {
      batal = true
      henti()
    }
  }, [aktif, versi])

  return { ...state, muatUlang: useCallback(() => setVersi(v => v + 1), []) }
}
