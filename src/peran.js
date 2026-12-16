// Peran akun & matriks hak akses (REV-001).
// Peran disimpan di users/{uid} (role, nama, email) dan dipakai juga oleh
// Firestore Rules, jadi tampilan aplikasi dan aturan server memakai sumber
// yang sama. Akun yang baru pertama kali masuk dibuat sebagai Operator dulu;
// admin menaikkan peran lewat menu Pengguna.

import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { daftarkanPengguna } from './stokService'

export const PERAN = ['operator', 'kasir', 'admin']

export const LABEL_PERAN = { operator: 'Operator', kasir: 'Kasir', admin: 'Admin' }

// Menu yang boleh dibuka tiap peran. Dipakai untuk menyembunyikan menu DAN
// memblokir view terlarang (bukan hanya menyembunyikan tombol).
export const IZIN_MENU = {
  operator: ['dashboard', 'pos', 'products', 'incoming', 'opname', 'expenses'],
  kasir: ['dashboard', 'pos'],
  admin: ['dashboard', 'pos', 'products', 'incoming', 'opname', 'expenses', 'reports', 'users'],
}

export const boleh = (role, menu) => (IZIN_MENU[role] || []).includes(menu)

const peranSah = v => (PERAN.includes(v) ? v : 'operator')

// Peran akun yang sedang login. Kalau dokumen users/{uid} belum ada, dibuat
// otomatis dengan peran Operator supaya akun tidak terkunci.
export function usePeran(user) {
  const [state, setState] = useState({ role: 'operator', loading: true, error: '', baru: false })

  useEffect(() => {
    if (!user || !db) return
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (snap.exists()) {
          if (!batal) setState({ role: peranSah(snap.data().role), loading: false, error: '', baru: false })
          return
        }
        await daftarkanPengguna({
          uid: user.uid,
          email: user.email || '',
          nama: user.displayName || (user.email || '').split('@')[0],
        })
        if (!batal) setState({ role: 'operator', loading: false, error: '', baru: true })
      } catch (err) {
        console.error('Gagal memuat peran akun:', err)
        if (!batal) setState({ role: 'operator', loading: false, error: err.message, baru: false })
      }
    })()
    return () => {
      batal = true
    }
  }, [user])

  return state
}

// Daftar akun (users) untuk halaman Pengguna, hanya dimuat saat dibutuhkan
export function useDaftarPengguna(aktif) {
  const [state, setState] = useState({ data: [], loading: false, error: '' })
  const [versi, setVersi] = useState(0)

  useEffect(() => {
    if (!aktif || !db) return
    let batal = false
    setState(s => ({ ...s, loading: true, error: '' }))
    ;(async () => {
      try {
        const snap = await getDocs(collection(db, 'users'))
        if (!batal) setState({ data: snap.docs.map(d => ({ id: d.id, ...d.data() })), loading: false, error: '' })
      } catch (err) {
        console.error('Gagal memuat daftar pengguna:', err)
        if (!batal) setState({ data: [], loading: false, error: err.message })
      }
    })()
    return () => {
      batal = true
    }
  }, [aktif, versi])

  return { ...state, muatUlang: () => setVersi(v => v + 1) }
}
