// Modal edit profil: nama tampilan bisa diubah, email tetap.
import { useState } from 'react'
import { updateProfile } from 'firebase/auth'
import { auth } from '../firebase'
import { Modal } from '../ui'

export default function ProfilModal({ namaAwal, email, close, onSaved, notify }) {
  const [nama, setNama] = useState(namaAwal)
  const [saving, setSaving] = useState(false)

  const simpan = async () => {
    const bersih = nama.trim()
    if (!bersih) return notify('Nama tidak boleh kosong')
    if (!navigator.onLine) return notify('Tidak ada koneksi internet. Profil belum disimpan.')
    setSaving(true)
    try {
      await updateProfile(auth.currentUser, { displayName: bersih })
      onSaved(bersih)
      notify('Profil berhasil diperbarui')
      close()
    } catch (err) {
      console.error('Gagal menyimpan profil:', err)
      notify('Gagal menyimpan profil: ' + err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title="Edit profil" close={close}>
      <div className="form-grid">
        <label>
          Nama tampilan
          <input value={nama} maxLength={40} autoFocus onChange={e => setNama(e.target.value)} />
        </label>
        <label>
          Email (tidak bisa diubah)
          <input value={email} disabled />
        </label>
      </div>
      <button className="primary save" onClick={simpan} disabled={saving}>
        {saving ? 'Menyimpan...' : 'Simpan profil'}
      </button>
    </Modal>
  )
}
