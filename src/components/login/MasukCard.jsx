// Form mode "masuk": email + kata sandi, tombol Masuk, alternatif Google,
// dan tautan ke daftar / lupa kata sandi.
import { s } from '../../auth/loginStyles'
import LoginKepala from './LoginKepala'
import PasswordField from './PasswordField'
import GoogleMark from './GoogleMark'
import NavigasiBawah from './NavigasiBawah'

export default function MasukCard({ login }) {
  return (
    <form className="masuk-form" onSubmit={login.onSubmit}>
      <LoginKepala judul={login.judul} subjudul={login.subjudul} />

      <input style={s.input} type="email" placeholder="Email" aria-label="Alamat email"
        name="email" autoComplete="email" inputMode="email"
        value={login.email} onChange={e => login.setEmail(e.target.value)} required autoFocus />
      <PasswordField
        value={login.password}
        onChange={e => login.setPassword(e.target.value)}
        tampil={login.showPassword}
        setTampil={login.setShowPassword}
      />

      {login.error && <p style={s.error} role="alert">{login.error}</p>}
      {login.info && <p style={s.info} role="status">{login.info}</p>}

      <button style={s.button} type="submit" disabled={login.loading}>
        {login.loading ? 'Memproses...' : login.tombol}
      </button>

      <div style={s.pemisah}>
        <span style={s.garis} />
        atau
        <span style={s.garis} />
      </div>
      <button type="button" style={s.google} onClick={login.masukGoogle} disabled={login.loading}>
        <GoogleMark /> Masuk dengan Google
      </button>

      <NavigasiBawah mode="masuk" gantiMode={login.gantiMode} />
    </form>
  )
}
