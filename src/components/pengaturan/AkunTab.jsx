// Tab AKUN (semua peran): edit profil, ganti kata sandi, dan suara notifikasi.
import { useState } from 'react'
import { updateProfile, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { doc, updateDoc } from 'firebase/firestore'
import { auth } from '../../firebase'
import { db } from '../../db'
import { Volume2, VolumeX } from 'lucide-react'
import PasswordInput from '../PasswordInput'

export default function AkunTab({ user, namaAwal, onSaved, notify, suara }) {
  const [nama, setNama] = useState(namaAwal)
  const [savingNama, setSavingNama] = useState(false)

  const [lama, setLama] = useState('')
  const [baru, setBaru] = useState('')
  const [ulang, setUlang] = useState('')
  // Tiap kolom punya toggle sendiri; semuanya kembali tersembunyi setelah
  // simpan berhasil atau form dibersihkan.
  const [tampilLama, setTampilLama] = useState(false)
  const [tampilBaru, setTampilBaru] = useState(false)
  const [tampilUlang, setTampilUlang] = useState(false)
  const [galatSandi, setGalatSandi] = useState('')
  const [savingSandi, setSavingSandi] = useState(false)

  const sembunyikanSemua = () => {
    setTampilLama(false)
    setTampilBaru(false)
    setTampilUlang(false)
  }

  // Akun Google tidak punya kata sandi di aplikasi ini.
  const akunGoogle = (user.providerData || []).some(p => p.providerId === 'google.com')
  const punyaSandi = (user.providerData || []).some(p => p.providerId === 'password')

  // Nama tampilan disimpan di dua tempat: Auth (dipakai header/sapaan) dan
  // users/{uid}.nama (dipakai menu Pengguna). Kalau penulisan Firestore gagal,
  // nama di Auth sudah berubah — beri tahu jelas, jangan diam.
  const simpanNama = async e => {
    e.preventDefault()
    const bersih = nama.trim()
    if (!bersih) return notify('Nama tampilan tidak boleh kosong')
    if (bersih.length > 40) return notify('Nama tampilan maksimal 40 karakter')
    if (!navigator.onLine) return notify('Tidak ada koneksi internet. Profil belum disimpan.')
    setSavingNama(true)
    try {
      await updateProfile(auth.currentUser, { displayName: bersih })
    } catch (err) {
      console.error('Gagal menyimpan profil:', err)
      notify('Gagal menyimpan profil: ' + err.message)
      setSavingNama(false)
      return
    }
    onSaved(bersih)
    try {
      if (!db) throw new Error('Firestore belum terkonfigurasi')
      await updateDoc(doc(db, 'users', user.uid), { nama: bersih })
      notify('Nama tampilan tersimpan')
    } catch (err) {
      console.error('Gagal menyimpan nama ke daftar pengguna:', err)
      notify(
        'Nama tampilan berubah, tetapi gagal disimpan ke daftar Pengguna: ' +
          (err.code || err.message) +
          '. Coba simpan lagi setelah koneksi pulih.'
      )
    }
    setSavingNama(false)
  }

  const simpanSandi = async e => {
    e.preventDefault()
    setGalatSandi('')
    if (!lama) return setGalatSandi('Kata sandi lama wajib diisi')
    if (baru.length < 6) return setGalatSandi('Kata sandi baru minimal 6 karakter')
    if (baru !== ulang) return setGalatSandi('Ulangi kata sandi baru dengan sama')
    if (baru === lama) return setGalatSandi('Kata sandi baru harus berbeda dari kata sandi lama')
    if (!navigator.onLine) return setGalatSandi('Tidak ada koneksi internet. Kata sandi belum diubah.')

    setSavingSandi(true)
    try {
      const kredensial = EmailAuthProvider.credential(user.email, lama)
      await reauthenticateWithCredential(auth.currentUser, kredensial)
      await updatePassword(auth.currentUser, baru)
      setLama('')
      setBaru('')
      setUlang('')
      sembunyikanSemua()
      notify('Kata sandi berhasil diganti')
    } catch (err) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setGalatSandi('Kata sandi lama salah')
      } else if (err.code === 'auth/too-many-requests') {
        setGalatSandi('Terlalu banyak percobaan. Coba lagi beberapa menit lagi')
      } else if (err.code === 'auth/weak-password') {
        setGalatSandi('Kata sandi baru terlalu lemah. Gunakan minimal 6 karakter')
      } else if (err.code === 'auth/requires-recent-login') {
        setGalatSandi('Sesi terlalu lama. Keluar lalu masuk lagi, kemudian ulangi')
      } else {
        setGalatSandi('Gagal mengganti kata sandi: ' + (err.code || err.message))
      }
    }
    setSavingSandi(false)
  }

  return (
    <div className="pengaturan-isi">
      <section className="card form-card">
        <h3>Edit profil</h3>
        <p className="pengaturan-note">Nama tampilan muncul di sidebar dan sapaan Dashboard.</p>
        <form onSubmit={simpanNama}>
          <label>
            Nama tampilan
            <input value={nama} maxLength={40} onChange={e => setNama(e.target.value)} />
          </label>
          <label>
            Email (tidak bisa diubah)
            <input value={user.email || ''} disabled />
          </label>
          <button className="primary" type="submit" disabled={savingNama}>
            {savingNama ? 'Menyimpan...' : 'Simpan profil'}
          </button>
        </form>
      </section>

      <section className="card form-card">
        <h3>Ganti kata sandi</h3>
        {!punyaSandi ? (
          <p className="pengaturan-note">
            {akunGoogle
              ? 'Masuk lewat Google. Kata sandi dikelola oleh akun Google, jadi tidak bisa diganti dari aplikasi ini.'
              : 'Akun ini tidak memakai kata sandi email (mis. masuk lewat Google), jadi kata sandi tidak bisa diganti dari aplikasi ini.'}
          </p>
        ) : (
          <>
            <p className="pengaturan-note">Masukkan kata sandi lama untuk memastikan perubahan oleh pemilik akun.</p>
            <form onSubmit={simpanSandi}>
              <label>
                Kata sandi lama
                <PasswordInput
                  value={lama}
                  onChange={e => setLama(e.target.value)}
                  tampil={tampilLama}
                  setTampil={setTampilLama}
                  placeholder="Kata sandi lama"
                  autoComplete="current-password"
                />
              </label>
              <label>
                Kata sandi baru
                <PasswordInput
                  value={baru}
                  onChange={e => setBaru(e.target.value)}
                  tampil={tampilBaru}
                  setTampil={setTampilBaru}
                  placeholder="Kata sandi baru"
                  autoComplete="new-password"
                  minLength={6}
                />
              </label>
              <label>
                Ulangi kata sandi baru
                <PasswordInput
                  value={ulang}
                  onChange={e => setUlang(e.target.value)}
                  tampil={tampilUlang}
                  setTampil={setTampilUlang}
                  placeholder="Ulangi kata sandi baru"
                  autoComplete="new-password"
                  minLength={6}
                />
              </label>
              {galatSandi && <p className="pengaturan-galat">{galatSandi}</p>}
              <button className="primary" type="submit" disabled={savingSandi}>
                {savingSandi ? 'Menyimpan...' : 'Ganti kata sandi'}
              </button>
            </form>
          </>
        )}
      </section>

      <section className="card form-card">
        <h3>Suara notifikasi</h3>
        <p className="pengaturan-note">
          Bunyi pendek saat ada barang baru habis/menipis atau akun baru menunggu persetujuan (khusus admin).
        </p>
        {suara.aktif ? (
          <button type="button" className="ghost pengaturan-suara" onClick={suara.ubahBisu}>
            <Volume2 size={16} /> {suara.bisu ? 'Suara bisu — aktifkan' : 'Suara aktif — bisukan'}
          </button>
        ) : (
          <button type="button" className="ghost pengaturan-suara" onClick={suara.aktifkan}>
            <VolumeX size={16} /> Ketuk untuk mengaktifkan suara
          </button>
        )}
      </section>
    </div>
  )
}
