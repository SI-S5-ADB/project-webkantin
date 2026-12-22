// Input kata sandi dengan tombol tampil/sembunyikan.
import { Eye, EyeOff } from 'lucide-react'
import { s } from '../../auth/loginStyles'

export default function PasswordField({ value, onChange, tampil, setTampil, minLength }) {
  return (
    <div style={s.passwordWrapper}>
      <input
        style={s.passwordInput}
        type={tampil ? 'text' : 'password'}
        placeholder="Kata sandi"
        value={value}
        onChange={onChange}
        required
        minLength={minLength}
      />
      <button
        type="button"
        style={s.eyeButton}
        onClick={() => setTampil(v => !v)}
        aria-label={tampil ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
      >
        {tampil ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  )
}
