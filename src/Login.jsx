// Halaman masuk/daftar/lupa kata sandi. Form per mode ada di components/login/,
// state & aksi auth di auth/useLogin.js.
import { useLogin } from './auth/useLogin'
import MasukCard from './components/login/MasukCard'
import DaftarCard from './components/login/DaftarCard'
import LupaSandi from './components/login/LupaSandi'
import PanelMerek from './components/login/PanelMerek'

export default function Login({ galatAwal = '' }) {
  const login = useLogin(galatAwal)

  return (
    <main className="masuk-page">
      <div className="masuk-card">
        {login.mode === 'masuk' && <MasukCard login={login} />}
        {login.mode === 'daftar' && <DaftarCard login={login} />}
        {login.mode === 'lupa' && <LupaSandi login={login} />}
        <PanelMerek />
      </div>
    </main>
  )
}
