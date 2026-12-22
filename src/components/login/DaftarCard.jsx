// Form mode "daftar": nama, email, kata sandi (min 6 karakter), tombol Daftar.
import { s } from '../../auth/loginStyles'
import LoginKepala from './LoginKepala'
import PasswordField from './PasswordField'
import NavigasiBawah from './NavigasiBawah'

export default function DaftarCard({ login }) {
  return (
    <form className="masuk-form" onSubmit={login.onSubmit}>
      <LoginKepala judul={login.judul} subjudul={login.subjudul} />

      <input style={s.input} type="text" placeholder="Nama" value={login.nama}
        onChange={e => login.setNama(e.target.value)} required autoFocus />
      <input style={s.input} type="email" placeholder="Email" value={login.email}
        onChange={e => login.setEmail(e.target.value)} required />
      <PasswordField
        value={login.password}
        onChange={e => login.setPassword(e.target.value)}
        tampil={login.showPassword}
        setTampil={login.setShowPassword}
        minLength={6}
      />

      {login.error && <p style={s.error}>{login.error}</p>}
      {login.info && <p style={s.info}>{login.info}</p>}

      <button style={s.button} type="submit" disabled={login.loading}>
        {login.loading ? 'Memproses...' : login.tombol}
      </button>

      <NavigasiBawah mode="daftar" gantiMode={login.gantiMode} />
    </form>
  )
}
