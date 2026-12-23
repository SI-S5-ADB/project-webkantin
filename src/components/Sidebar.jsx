// Sidebar: logo, outlet aktif, daftar menu sesuai peran, pengaturan/keluar, profil.
// Di HP elemen ini menjadi drawer (kelas "buka" dikendalikan App).
import { signOut } from 'firebase/auth'
import { ChevronDown, LogOut, Settings, X } from 'lucide-react'
import { auth } from '../firebase'
import { LABEL_PERAN } from '../peran'
import { inisial, nav } from '../nav'

export default function Sidebar({
  drawer,
  tutupDrawer,
  view,
  setView,
  access,
  masuk,
  namaTampil,
  role,
  kePengaturan,
}) {
  return (
    <aside className={'sidebar' + (drawer ? ' buka' : '')}>
      <button type="button" className="drawer-x" onClick={tutupDrawer} aria-label="Tutup menu">
        <X size={18} />
      </button>
      <div className="brand">
        {/* Sidebar penuh memakai logo lebar; sidebar lipat/HP memakai logo persegi 40px */}
        <img className="brand-wide" src="/img/logo-biber-wide.jpg" width="150" height="76" alt="Biber Food & Drink" />
        <img className="brand-mark" src="/img/logo-biber.jpg" width="40" height="40" alt="Biber Food & Drink" />
      </div>
      <div
        className="store"
        title="Outlet aktif: Biber Food & Drink"
        aria-label="Outlet aktif: Biber Food & Drink"
      >
        <div className="store-icon">🏪</div>
        <div className="store-text">
          <small>Outlet aktif</small>
          <b>Biber Food & Drink</b>
        </div>
        <ChevronDown size={16} />
      </div>
      <p className="nav-label">MENU UTAMA</p>
      <nav>
        {nav
          .filter(n => access(n))
          .map(n => {
            const Icon = n.icon
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setView(n.id)
                  tutupDrawer()
                }}
                className={view === n.id ? 'active' : ''}
                aria-current={view === n.id ? 'page' : undefined}
              >
                <Icon size={19} aria-hidden="true" />
                {n.text}
                {n.id === 'incoming' && masuk.data.length > 0 && <em>{masuk.data.length}</em>}
              </button>
            )
          })}
      </nav>
      <div className="sidebar-bottom">
        <button
          onClick={() => {
            kePengaturan()
            tutupDrawer()
          }}
        >
          <Settings size={19} /> Pengaturan
        </button>
        <button
          onClick={() => {
            tutupDrawer()
            signOut(auth)
          }}
        >
          <LogOut size={19} /> Keluar
        </button>
        <div className="profile" style={{ cursor: 'pointer' }} onClick={kePengaturan}>
          <div className="avatar">{inisial(namaTampil)}</div>
          <div>
            <b>{namaTampil}</b>
            <span>{LABEL_PERAN[role]}</span>
          </div>
          <ChevronDown size={15} />
        </div>
      </div>
    </aside>
  )
}
