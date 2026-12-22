// App shell: sidebar, header, lonceng, dan halaman-halaman (lazy per halaman).
import { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { signOut, updateProfile } from 'firebase/auth'
import { auth } from './firebase'
import { db } from './db'
import { getCategoryMeta } from './kategori'
import { LABEL_PERAN, MENUNGGU, boleh, usePeran, useDaftarPengguna } from './peran'
import { ringkasanStok, useBarangMasukMenunggu, usePengawasNotif } from './notifikasi'
import { useSuara } from './suara'
import { kunciTanggal } from './laporan'
import { simpanPenjualan } from './stokService'
import { Modal } from './ui'
import {
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  PackagePlus,
  ClipboardCheck,
  BarChart3,
  Boxes,
  ChevronDown,
  Bell,
  Settings,
  ChevronRight,
  WalletCards,
  AlertTriangle,
  Check,
  Menu,
  X,
  CalendarDays,
  Volume2,
  VolumeX,
  UsersRound,
} from 'lucide-react'

const Dashboard = lazy(() => import('./pages/dashboard'))
const POS = lazy(() => import('./pages/pos'))
const Products = lazy(() => import('./pages/products'))
const Incoming = lazy(() => import('./pages/incoming'))
const Opname = lazy(() => import('./pages/opname'))
const Expenses = lazy(() => import('./pages/expenses'))
const Reports = lazy(() => import('./pages/reports'))
const Pengguna = lazy(() => import('./pages/users'))
// Kalender hanya dimuat saat tombol tanggal diklik.
const DatePicker = lazy(() => import('./DatePicker'))

const nav = [
  { id: 'dashboard', text: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', text: 'Kasir / Transaksi', icon: ShoppingBag },
  { id: 'products', text: 'Data Barang', icon: Boxes },
  { id: 'incoming', text: 'Barang Masuk', icon: PackagePlus },
  { id: 'opname', text: 'Stok Opname', icon: ClipboardCheck },
  { id: 'expenses', text: 'Biaya Operasional', icon: WalletCards },
  { id: 'reports', text: 'Laporan Keuangan', icon: BarChart3 },
  { id: 'users', text: 'Pengguna', icon: UsersRound },
]

export const sapaan = d => {
  const h = d.getHours()
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

export const inisial = nama =>
  nama
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '?'

// Lonceng notifikasi: ringkasan stok (semua peran), akun menunggu (admin),
// barang masuk belum diproses (admin/operator). Tidak ada query DI luar data
// yang sudah dimuat App, kecuali `pergerakanStok` yang dibatasi 50 dokumen.
// Item diklik = pindah ke halaman terkait; klik di luar / Escape menutup panel.
function Lonceng({ role, products, pengguna, masuk, setView, goyang, sorotan, belumDibaca, tandaiDibaca, bersihkan, suara }) {
  const [buka, setBuka] = useState(false)
  const wrap = useRef(null)
  const stok = useMemo(() => ringkasanStok(products), [products])
  const menunggu = role === 'admin' ? pengguna.data.filter(u => (u.role || MENUNGGU) === MENUNGGU).length : 0
  const masukBelum = role === 'admin' || role === 'operator' ? masuk.data.length : 0
  const total = (stok.ada ? 1 : 0) + (menunggu > 0 ? 1 : 0) + (masukBelum > 0 ? 1 : 0)
  // Kasir tidak boleh membuka Data Barang — arahkan ke Dashboard yang juga
  // menampilkan stok menipis.
  const halamanStok = boleh(role, 'products') ? 'products' : 'dashboard'

  // Klik di luar panel menutup; Escape juga menutup.
  useEffect(() => {
    if (!buka) return
    const diLuar = e => {
      if (wrap.current && !wrap.current.contains(e.target)) setBuka(false)
    }
    const escape = e => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('mousedown', diLuar)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', diLuar)
      document.removeEventListener('keydown', escape)
    }
  }, [buka])

  const bukaHalaman = v => {
    setBuka(false)
    setView(v)
  }

  // Membuka panel mematikan titik merah; daftar baru dibersihkan saat ditutup.
  const toggle = () => {
    setBuka(v => {
      if (v) bersihkan()
      else tandaiDibaca()
      return !v
    })
  }

  return (
    <div className="bell-wrap" ref={wrap}>
      <button
        className={'bell' + (goyang ? ' goyang' : '')}
        aria-label="Notifikasi"
        aria-expanded={buka}
        onClick={toggle}
      >
        <Bell size={20} />
        {(total > 0 || belumDibaca) && <i />}
      </button>
      {buka && (
        <div className="notif-panel" role="dialog" aria-label="Notifikasi">
          <div className="notif-head">
            <span>Notifikasi</span>
            {role === 'admin' &&
              (suara.aktif ? (
                <button type="button" className="notif-sound" onClick={suara.ubahBisu}>
                  <Volume2 size={14} /> {suara.bisu ? 'Aktifkan suara' : 'Bisukan suara'}
                </button>
              ) : (
                <button type="button" className="notif-sound nyala" onClick={suara.aktifkan}>
                  <VolumeX size={14} /> Ketuk untuk mengaktifkan suara
                </button>
              ))}
          </div>
          {sorotan.length > 0 && (
            <div className="notif-baru">
              {sorotan.map(s => (
                <div className="notif-baru-item" key={s.id}>
                  <AlertTriangle size={14} />
                  <span>{s.teks}</span>
                </div>
              ))}
            </div>
          )}
          {total === 0 && sorotan.length === 0 && <p className="notif-empty">Tidak ada peringatan.</p>}
          {stok.ada && (
            <button className="notif-item" onClick={() => bukaHalaman(halamanStok)}>
              <AlertTriangle size={16} />
              <span>
                <b>
                  {stok.habis > 0
                    ? `${stok.habis} barang stok habis`
                    : `${stok.menipis} barang stok menipis`}
                </b>
                {stok.habis > 0 && stok.menipis > 0 && <small>{stok.menipis} barang menipis</small>}
                {stok.teratas.map(x => (
                  <small key={x.id}>
                    {x.nama} · {x.stok > 0 ? `sisa ${x.stok} ${x.unit}` : 'habis'}
                  </small>
                ))}
              </span>
            </button>
          )}
          {menunggu > 0 && (
            <button className="notif-item" onClick={() => bukaHalaman('users')}>
              <UsersRound size={16} />
              <span>
                <b>{menunggu} akun menunggu persetujuan</b>
                <small>Buka menu Pengguna untuk menyetujui</small>
              </span>
            </button>
          )}
          {masukBelum > 0 && (
            <button className="notif-item" onClick={() => bukaHalaman('incoming')}>
              <PackagePlus size={16} />
              <span>
                <b>{masukBelum} barang masuk belum diproses</b>
                <small>Buka Barang Masuk untuk menandai</small>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// Akun dengan peran "menunggu": satu halaman saja, tanpa menu, plus tombol keluar.
function MenungguPersetujuan({ nama, email, error, periksa }) {
  // Periksa ulang berkala supaya akun langsung masuk setelah admin menyetujui.
  useEffect(() => {
    const t = setInterval(periksa, 20000)
    return () => clearInterval(t)
  }, [periksa])

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--merah-lembut)', padding: 16 }}>
      <div
        style={{
          width: '100%', maxWidth: 380, background: '#fff', borderRadius: 16, padding: 28,
          boxShadow: '0 8px 30px rgba(0,0,0,.08)', display: 'grid', gap: 12, textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40 }}>⏳</div>
        <h2 style={{ margin: 0 }}>Menunggu persetujuan admin</h2>
        <p style={{ margin: 0, color: '#666', fontSize: 14 }}>
          Akun <b>{nama}</b> ({email}) sudah terdaftar, tetapi belum punya akses. Admin akan memilih
          peran untuk akun ini. Halaman ini otomatis terbuka setelah disetujui.
        </p>
        {error && <p style={{ margin: 0, color: 'var(--peringatan)', fontSize: 13 }}>Gagal memeriksa status: {error}</p>}
        <button
          type="button"
          onClick={() => signOut(auth)}
          style={{
            padding: 12, border: 0, borderRadius: 10, background: 'var(--merah)', color: '#fff',
            fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: 8,
          }}
        >
          <LogOut size={18} /> Keluar
        </button>
        <button type="button" onClick={periksa} style={{ background: 'none', border: 0, color: 'var(--merah-tua)', fontSize: 13, cursor: 'pointer' }}>
          Periksa status sekarang
        </button>
      </div>
    </div>
  )
}

function ProfilModal({ namaAwal, email, close, onSaved, notify }) {
  const [nama, setNama] = useState(namaAwal)
  const [saving, setSaving] = useState(false)

  const simpan = async () => {
    const bersih = nama.trim()
    if (!bersih) return notify('Nama tidak boleh kosong')
    if (!navigator.onLine) return notify('Tidak ada koneksi internet. Profil belum disimpan.')
    setSaving(true)
    try {
      await updateProfile(auth.currentUser, { displayName: bersih })
      onSaved(bersih)
      notify('Profil berhasil diperbarui')
      close()
    } catch (err) {
      console.error('Gagal menyimpan profil:', err)
      notify('Gagal menyimpan profil: ' + err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title="Edit profil" close={close}>
      <div className="form-grid">
        <label>
          Nama tampilan
          <input value={nama} maxLength={40} autoFocus onChange={e => setNama(e.target.value)} />
        </label>
        <label>
          Email (tidak bisa diubah)
          <input value={email} disabled />
        </label>
      </div>
      <button className="primary save" onClick={simpan} disabled={saving}>
        {saving ? 'Menyimpan...' : 'Simpan profil'}
      </button>
    </Modal>
  )
}

export default function App({ user }) {
  const [view, setView] = useState('dashboard'),
    [products, setProducts] = useState([]),
    [cart, setCart] = useState([]),
    [search, setSearch] = useState(''),
    [toast, setToast] = useState(''),
    [loading, setLoading] = useState(true),
    [now, setNow] = useState(new Date()),
    [profilNama, setProfilNama] = useState(user?.displayName || ''),
    [editProfil, setEditProfil] = useState(false),
    [drawer, setDrawer] = useState(false),
    [tanggal, setTanggal] = useState(() => new Date()),
    [pilihTanggal, setPilihTanggal] = useState(false),
    [menuProfil, setMenuProfil] = useState(false),
    [goyang, setGoyang] = useState(false)

  // Peran dari akun login (users/{uid}), bukan dropdown manual
  const peran = usePeran(user)
  const role = peran.role

  // Lonceng notifikasi: daftar akun hanya dimuat untuk admin, barang masuk hanya
  // untuk admin/operator — keduanya mengikuti izin Firestore Rules per peran.
  const daftarPengguna = useDaftarPengguna(role === 'admin')
  const suara = useSuara()
  // Suara + getar lonceng hanya untuk admin; operator/kasir tidak.
  const pengawas = usePengawasNotif({ aktif: role === 'admin', products, pengguna: daftarPengguna })

  useEffect(() => {
    if (!pengawas.sinyal) return
    setGoyang(true)
    suara.bunyi()
    const t = setTimeout(() => setGoyang(false), 800)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pengawas.sinyal])
  const masuk = useBarangMasukMenunggu(role === 'admin' || role === 'operator')

  // Drawer sidebar di HP: body tidak boleh ikut ter-scroll saat drawer terbuka,
  // Escape menutup, dan drawer otomatis menutup saat pindah halaman.
  useEffect(() => {
    if (!drawer) return
    const simpan = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escape = e => {
      if (e.key === 'Escape') setDrawer(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      document.body.style.overflow = simpan
      window.removeEventListener('keydown', escape)
    }
  }, [drawer])

  useEffect(() => {
    setDrawer(false)
  }, [view])

  // Tanggal tampilan kembali ke hari ini setiap kali login/akun berganti.
  useEffect(() => {
    setTanggal(new Date())
    setPilihTanggal(false)
    setMenuProfil(false)
  }, [user?.uid])

  // Menu profil kecil: klik di luar menutup.
  useEffect(() => {
    if (!menuProfil) return
    const tutup = e => {
      if (!e.target.closest('.profil-wrap')) setMenuProfil(false)
    }
    document.addEventListener('mousedown', tutup)
    return () => document.removeEventListener('mousedown', tutup)
  }, [menuProfil])

  // Nama tampilan mengikuti akun yang login (sesi ditangani main.jsx)
  useEffect(() => {
    setProfilNama(user?.displayName || '')
  }, [user])

  // Jam berjalan: sapaan dan tanggal di header ikut berubah tiap menit
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!user) {
      setProducts([])
      return
    }
    if (!db) {
      setLoading(false)
      return
    }
    const henti = onSnapshot(
      query(collection(db, 'barang'), orderBy('nama')),
      snap => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        const formatted = data.map(item => {
          const meta = getCategoryMeta(item.kategori || item.category)
          return {
            ...item,
            name: item.nama || item.name || '',
            category: item.kategori || item.category || 'Lainnya',
            buy: item.hargaModal ?? item.buy ?? 0,
            sell: item.hargaJual ?? item.sell ?? 0,
            stock: item.stok ?? item.stock ?? 0,
            min: item.batasMinimal ?? item.min ?? 0,
            unit: item.unit || 'pcs',
            barcode: item.barcode || '',
            color: item.color || meta.color,
            icon: item.icon || meta.icon,
          }
        })
        setProducts(formatted)
        setLoading(false)
      },
      err => {
        console.error('Error fetching barang from Firestore:', err)
        setLoading(false)
      }
    )
    return () => henti()
  }, [user])

  const notify = t => {
    setToast(t)
    setTimeout(() => setToast(''), 3500)
  }

  const access = item => boleh(role, item.id)

  // View terlarang ditutup: kartu "Akses ditolak" ditampilkan, bukan di-redirect
  // supaya penolakan terlihat. Redirect hanya saat peran akun berubah.
  const roleAwal = useRef('')
  useEffect(() => {
    if (roleAwal.current && roleAwal.current !== role && !boleh(role, view)) setView('dashboard')
    roleAwal.current = role
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role])

  useEffect(() => {
    if (peran.baru) notify('Akun ini belum terdaftar sebagai staf. Hubungi admin untuk persetujuan.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peran.baru])

  const addCart = p => {
    const stock = p.stock ?? p.stok ?? 0
    if (stock <= 0) return notify('Stok barang sudah habis')
    setCart(c => {
      const found = c.find(x => x.id === p.id)
      return found
        ? c.map(x => (x.id === p.id ? { ...x, qty: Math.min(x.qty + 1, stock) } : x))
        : [...c, { ...p, qty: 1 }]
    })
  }

  const changeQty = (id, amount) =>
    setCart(c =>
      c.map(x => {
        if (x.id !== id) return x
        const stock = x.stock ?? x.stok ?? 0
        return { ...x, qty: Math.max(1, Math.min(stock, x.qty + amount)) }
      })
    )

  const total = cart.reduce((s, x) => s + (x.sell ?? x.hargaJual ?? 0) * x.qty, 0)

  // Mengembalikan true bila transaksi tersimpan (dipakai POS untuk reset form).
  const complete = async paid => {
    if (!cart.length) {
      notify('Pilih barang terlebih dahulu')
      return false
    }
    try {
      await simpanPenjualan(cart, paid)
    } catch (err) {
      console.error('Gagal menyimpan transaksi:', err)
      notify('Gagal menyimpan transaksi: ' + err.message)
      return false
    }
    setProducts(ps =>
      ps.map(p => {
        const x = cart.find(i => i.id === p.id)
        if (!x) return p
        const currentStock = p.stock ?? p.stok ?? 0
        const updated = Math.max(0, currentStock - x.qty)
        return { ...p, stock: updated, stok: updated }
      })
    )
    setCart([])
    notify('Transaksi berhasil disimpan dan stok diperbarui')
    return true
  }

  const namaTampil = profilNama || user.email?.split('@')[0] || 'Pengguna'

  // Tanggal header hanya memfilter tampilan (Dashboard). Kasir & penyimpanan
  // transaksi tetap memakai serverTimestamp.
  const bukanHariIni = kunciTanggal(tanggal) !== kunciTanggal(now)
  const labelTanggal = tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  const hariTanggal = tanggal.toLocaleDateString('id-ID', { weekday: 'long' })
  const judulHalaman = nav.find(x => x.id === view)?.text || 'Dashboard'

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

  return (
    <div className="shell">
      <aside className={'sidebar' + (drawer ? ' buka' : '')}>
        <button type="button" className="drawer-x" onClick={() => setDrawer(false)} aria-label="Tutup menu">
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
                  onClick={() => {
                    setView(n.id)
                    setDrawer(false)
                  }}
                  className={view === n.id ? 'active' : ''}
                >
                  <Icon size={19} />
                  {n.text}
                  {n.id === 'incoming' && masuk.data.length > 0 && <em>{masuk.data.length}</em>}
                </button>
              )
            })}
        </nav>
        <div className="sidebar-bottom">
          <button
            onClick={() => {
              setEditProfil(true)
              setDrawer(false)
            }}
          >
            <Settings size={19} /> Pengaturan
          </button>
          <button
            onClick={() => {
              setDrawer(false)
              signOut(auth)
            }}
          >
            <LogOut size={19} /> Keluar
          </button>
          <div className="profile" style={{ cursor: 'pointer' }} onClick={() => setEditProfil(true)}>
            <div className="avatar">{inisial(namaTampil)}</div>
            <div>
              <b>{namaTampil}</b>
              <span>{LABEL_PERAN[role]}</span>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
      {drawer && <div className="drawer-back" onClick={() => setDrawer(false)} aria-hidden="true" />}
      <main>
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
              pengguna={daftarPengguna}
              masuk={masuk}
              setView={setView}
              goyang={goyang}
              sorotan={pengawas.sorotan}
              belumDibaca={pengawas.belumDibaca}
              tandaiDibaca={pengawas.tandaiDibaca}
              bersihkan={pengawas.bersihkan}
              suara={suara}
            />
            <div className="profil-wrap">
              <button
                type="button"
                className="role-badge"
                onClick={() => setMenuProfil(v => !v)}
                aria-haspopup="menu"
                aria-expanded={menuProfil}
                title="Akun dan peran"
              >
                <span className="role-teks">{peran.loading ? 'Memuat peran...' : LABEL_PERAN[role]}</span>
                <span className="role-initial" aria-hidden="true">{inisial(namaTampil)}</span>
                <ChevronDown size={13} />
              </button>
              {menuProfil && (
                <div className="profil-pop" role="menu">
                  <b>{namaTampil}</b>
                  <span>{LABEL_PERAN[role]}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuProfil(false)
                      setEditProfil(true)
                    }}
                  >
                    <Settings size={15} /> Pengaturan
                  </button>
                  <button
                    type="button"
                    className="keluar"
                    onClick={() => {
                      setMenuProfil(false)
                      signOut(auth)
                    }}
                  >
                    <LogOut size={15} /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        {loading && <div style={{ padding: '16px 28px', color: '#666', fontSize: 14 }}>Memuat data produk...</div>}
        {!boleh(role, view) && (
          <section className="content">
            <div className="card" style={{ padding: 28 }}>
              <h3>Akses ditolak</h3>
              <p style={{ margin: '8px 0 14px', color: '#666' }}>
                Peran {LABEL_PERAN[role]} tidak memiliki izin untuk membuka halaman ini.
              </p>
              <button className="ghost" onClick={() => setView('dashboard')}>
                Kembali ke Dashboard
              </button>
            </div>
          </section>
        )}
        <Suspense fallback={<div style={{ padding: 24, color: 'var(--muted)' }}>Memuat halaman...</div>}>
        {view === 'dashboard' && boleh(role, 'dashboard') && <Dashboard products={products} setView={setView} tanggal={tanggal} />}
        {view === 'pos' && boleh(role, 'pos') && (
          <POS
            products={products}
            cart={cart}
            search={search}
            setSearch={setSearch}
            addCart={addCart}
            changeQty={changeQty}
            setCart={setCart}
            total={total}
            complete={complete}
            notify={notify}
          />
        )}
        {view === 'products' && boleh(role, 'products') && (
          <Products products={products} setProducts={setProducts} notify={notify} />
        )}
        {view === 'incoming' && boleh(role, 'incoming') && (
          <Incoming products={products} setProducts={setProducts} notify={notify} masuk={masuk} />
        )}
        {view === 'opname' && boleh(role, 'opname') && (
          <Opname products={products} setProducts={setProducts} notify={notify} />
        )}
        {view === 'expenses' && boleh(role, 'expenses') && <Expenses notify={notify} />}
        {view === 'reports' && boleh(role, 'reports') && <Reports />}
        {view === 'users' && boleh(role, 'users') && (
          <Pengguna notify={notify} saya={user.uid} daftar={daftarPengguna} />
        )}
        </Suspense>
      </main>
      {editProfil && (
        <ProfilModal
          namaAwal={namaTampil}
          email={user.email || ''}
          close={() => setEditProfil(false)}
          onSaved={setProfilNama}
          notify={notify}
        />
      )}
      {toast && (
        <div className="toast" style={{ zIndex: 9999 }}>
          <Check size={18} />
          {toast}
        </div>
      )}
    </div>
  )
}
