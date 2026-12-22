// Input kata sandi halaman masuk/daftar: memakai komponen bersama PasswordInput
// supaya ikon tampil/sembunyikan sama dengan Pengaturan → Akun.
import { s } from '../../auth/loginStyles'
import PasswordInput from '../PasswordInput'

export default function PasswordField({ value, onChange, tampil, setTampil, minLength }) {
  return (
    <PasswordInput
      value={value}
      onChange={onChange}
      tampil={tampil}
      setTampil={setTampil}
      minLength={minLength}
      style={{ ...s.passwordInput, paddingRight: 52 }}
    />
  )
}
