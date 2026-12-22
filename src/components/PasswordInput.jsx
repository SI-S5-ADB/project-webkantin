// Input kata sandi bersama (Login/Daftar dan Pengaturan → Akun) dengan tombol
// tampil/sembunyikan. Tombol type="button" supaya tidak men-submit form, area
// ketuk 44x44, dan input diberi padding kanan agar ikon tidak menimpa teks.
// Bisa dipakai terkendali (tampil + setTampil dari induk) atau mandiri.
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordInput({
  value,
  onChange,
  tampil,
  setTampil,
  placeholder = 'Kata sandi',
  autoComplete = 'current-password',
  minLength,
  required = true,
  id,
  name,
  style,
}) {
  const [lokal, setLokal] = useState(false)
  const lihat = tampil === undefined ? lokal : tampil
  const ubah = () => (setTampil ? setTampil(v => !v) : setLokal(v => !v))

  return (
    <span className="sandi-wrap">
      <input
        className="sandi-input"
        style={style}
        type={lihat ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        id={id}
        name={name}
      />
      <button
        type="button"
        className="sandi-eye"
        onClick={ubah}
        aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        aria-pressed={lihat}
        title={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
      >
        {lihat ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </span>
  )
}
