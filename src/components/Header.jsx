// Header: tombol menu (HP), judul + breadcrumb, tombol tanggal (dengan kalender
// lazy), lonceng notifikasi, dan menu profil peran.
import { Suspense, lazy } from 'react'
import { CalendarDays, ChevronDown, Menu } from 'lucide-react'
import Lonceng from './Lonceng'
import ProfilMenu from './ProfilMenu'
import { sapaan } from '../nav'

// Kalender hanya dimuat saat tombol tanggal diklik.
const DatePicker = lazy(() => import('../DatePicker'))

export default function Header({
  drawer,
  setDrawer,
  view,
  judulHalaman,
  now,
  namaTampil,
  bukanHariIni,
  labelTanggal,
  hariTanggal,
  pilihTanggal,
  setPilihTanggal,
  tanggal,
  setTanggal,
  role,
  peran,
  products,
  pengguna,
  masuk,
  setView,
  goyang,
  pengawas,
  suara,
  menuProfil,
  setMenuProfil,
  kePengaturan,
}) {
  return (
    <header>
      <div className="header-leading">
        <button
          type="button"
          className="mobile-menu"
          aria-label={drawer ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={drawer}
          onClick={() => setDrawer(v => !v)}
        >
          <Menu />
        </button>
        <img className="header-mark" src="/img/logo-biber.jpg" width="36" height="36" alt="Biber Food & Drink" />
      </div>
      <div className="header-title">
        <p className="crumb">{judulHalaman}</p>
        <h1 title={judulHalaman}>
          {view === 'dashboard'
            ? `${sapaan(now)}, ${namaTampil.split(' ')[0]}!`
            : judulHalaman}
        </h1>
      </div>
      <div className="header-actions">
        <div className="date-wrap">
          <button
            type="button"
            className={'date' + (bukanHariIni ? ' ubah' : '')}
            onClick={() => setPilihTanggal(v => !v)}
            aria-haspopup="dialog"
            aria-expanded={pilihTanggal}
            title={`${hariTanggal}, ${labelTanggal}`}
          >
            <CalendarDays size={15} />
            <span className="date-teks">{labelTanggal}</span>
            {bukanHariIni && <span className="date-dot" aria-hidden="true" />}
            {bukanHariIni && <span className="date-flag">Melihat data</span>}
            <ChevronDown size={14} />
          </button>
          {pilihTanggal && (
            <Suspense fallback={null}>
              <DatePicker
                nilai={tanggal}
                pilih={setTanggal}
                close={() => setPilihTanggal(false)}
              />
            </Suspense>
          )}
        </div>
        <Lonceng
          role={role}
          products={products}
          pengguna={pengguna}
          masuk={masuk}
          setView={setView}
          goyang={goyang}
          sorotan={pengawas.sorotan}
          belumDibaca={pengawas.belumDibaca}
          tandaiDibaca={pengawas.tandaiDibaca}
          bersihkan={pengawas.bersihkan}
          suara={suara}
        />
        <ProfilMenu
          buka={menuProfil}
          setBuka={setMenuProfil}
          peran={peran}
          role={role}
          namaTampil={namaTampil}
          kePengaturan={kePengaturan}
        />
      </div>
    </header>
  )
}
