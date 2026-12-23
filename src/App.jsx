// App shell: menyusun sidebar, header, dan halaman. Komponen ada di components/,
// state Firestore & keranjang di hooks/.
import { useState } from 'react'
import { DITOLAK, MENUNGGU, boleh, usePeran, useDaftarPengguna } from './peran'
import { useBarangMasukMenunggu, usePengawasNotif } from './notifikasi'
import { useSuara } from './suara'
import { kunciTanggal } from './laporan'
import { semuaHalaman } from './nav'
import Header from './components/Header'
import Sidebar from './components/Sidebar'
import Halaman from './components/Halaman'
import MenungguPersetujuan from './components/MenungguPersetujuan'
import Ditolak from './components/Ditolak'
import Toast from './components/Toast'
import PitaOffline from './components/PitaOffline'
import { useProduk } from './hooks/useProduk'
import { useKeranjang } from './hooks/useKeranjang'
import { useToast } from './hooks/useToast'
import { useJam, useDrawer, useTanggal, useMenuProfil, usePeranAkses, useNamaTampil, useGetarNotif } from './hooks/useShellState'

export default function App({ user }) {
  const [view, setView] = useState('dashboard')
  const [search, setSearch] = useState('')

  // Peran dari akun login (users/{uid}), bukan dropdown manual
  const peran = usePeran(user)
  const role = peran.role

  // Akun "menunggu" tidak boleh menembak query apa pun: listener barang baru
  // dimulai setelah peran diketahui dan bukan "menunggu".
  const { products, setProducts, loading } = useProduk(role === MENUNGGU || role === DITOLAK ? null : user)
  // Lonceng notifikasi: daftar akun hanya dimuat untuk admin, barang masuk hanya
  // untuk admin/operator — keduanya mengikuti izin Firestore Rules per peran.
  const daftarPengguna = useDaftarPengguna(role === 'admin')
  const masuk = useBarangMasukMenunggu(role === 'admin' || role === 'operator')

  const suara = useSuara()
  // Suara + getar lonceng hanya untuk admin; operator/kasir tidak.
  const pengawas = usePengawasNotif({ aktif: role === 'admin', products, pengguna: daftarPengguna })

  const now = useJam()
  const { drawer, setDrawer } = useDrawer(view)
  const { menuProfil, setMenuProfil } = useMenuProfil()
  const { tanggal, setTanggal, pilihTanggal, setPilihTanggal } = useTanggal(user, setMenuProfil)
  const { toast, notify } = useToast()
  const { cart, setCart, addCart, changeQty, total, complete } = useKeranjang({ setProducts, notify })

  usePeranAkses({ role, view, setView, baru: peran.baru, notify })
  const goyang = useGetarNotif(pengawas, suara)
  const { namaTampil, setProfilNama } = useNamaTampil(user)
  const access = item => boleh(role, item.id)

  // Tanggal header hanya memfilter tampilan (Dashboard). Kasir & penyimpanan
  // transaksi tetap memakai serverTimestamp.
  const bukanHariIni = kunciTanggal(tanggal) !== kunciTanggal(now)
  const labelTanggal = tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  const hariTanggal = tanggal.toLocaleDateString('id-ID', { weekday: 'long' })
  const judulHalaman = semuaHalaman.find(x => x.id === view)?.text || 'Dashboard'

  // Akun menunggu persetujuan: tidak ada menu sama sekali, hanya halaman tunggu.
  if (peran.loading) return <div style={{ padding: 24, color: '#666' }}>Memuat peran akun...</div>
  if (role === MENUNGGU) {
    return (
      <MenungguPersetujuan
        nama={peran.nama || namaTampil}
        email={user.email || ''}
        error={peran.error}
        periksa={peran.muatUlang}
      />
    )
  }
  // Akun ditolak: satu kartu, tanpa header/lonceng/menu.
  if (role === DITOLAK) {
    return <Ditolak nama={peran.nama || namaTampil} email={user.email || ''} periksa={peran.muatUlang} />
  }

  return (
    <div className="shell">
      <a className="lewati-konten" href="#konten">
        Lewati ke konten utama
      </a>
      <Sidebar
        drawer={drawer}
        tutupDrawer={() => setDrawer(false)}
        view={view}
        setView={setView}
        access={access}
        masuk={masuk}
        namaTampil={namaTampil}
        role={role}
        kePengaturan={() => setView('pengaturan')}
      />
      {drawer && <div className="drawer-back" onClick={() => setDrawer(false)} aria-hidden="true" />}
      <main id="konten" tabIndex={-1}>
        <Header
          drawer={drawer}
          setDrawer={setDrawer}
          view={view}
          judulHalaman={judulHalaman}
          now={now}
          namaTampil={namaTampil}
          bukanHariIni={bukanHariIni}
          labelTanggal={labelTanggal}
          hariTanggal={hariTanggal}
          pilihTanggal={pilihTanggal}
          setPilihTanggal={setPilihTanggal}
          tanggal={tanggal}
          setTanggal={setTanggal}
          role={role}
          peran={peran}
          products={products}
          pengguna={daftarPengguna}
          masuk={masuk}
          setView={setView}
          goyang={goyang}
          pengawas={pengawas}
          suara={suara}
          menuProfil={menuProfil}
          setMenuProfil={setMenuProfil}
          kePengaturan={() => setView('pengaturan')}
        />
        <Halaman
          view={view}
          role={role}
          setView={setView}
          loading={loading}
          products={products}
          setProducts={setProducts}
          cart={cart}
          search={search}
          setSearch={setSearch}
          addCart={addCart}
          changeQty={changeQty}
          setCart={setCart}
          total={total}
          complete={complete}
          notify={notify}
          masuk={masuk}
          tanggal={tanggal}
          daftarPengguna={daftarPengguna}
          user={user}
          namaTampil={namaTampil}
          setProfilNama={setProfilNama}
          suara={suara}
        />
      </main>
      {toast && <Toast pesan={toast} />}
      <PitaOffline />
    </div>
  )
}
