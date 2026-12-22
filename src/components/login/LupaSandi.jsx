// Form mode "lupa kata sandi": email + tombol kirim tautan.
import { s } from '../../auth/loginStyles'
import LoginKepala from './LoginKepala'
import NavigasiBawah from './NavigasiBawah'

export default function LupaSandi({ login }) {
  return (
    <form className="masuk-form" onSubmit={login.onSubmit}>
      <LoginKepala judul={login.judul} subjudul={login.subjudul} />

      <input style={s.input} type="email" placeholder="Email" value={login.email}
        onChange={e => login.setEmail(e.target.value)} required autoFocus />

      {login.error && <p style={s.error}>{login.error}</p>}
      {login.info && <p style={s.info}>{login.info}</p>}

      <button style={s.button} type="submit" disabled={login.loading}>
        {login.loading ? 'Memproses...' : login.tombol}
      </button>

      <NavigasiBawah mode="lupa" gantiMode={login.gantiMode} />
    </form>
  )
}
