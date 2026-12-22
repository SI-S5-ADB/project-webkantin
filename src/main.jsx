import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from './firebase'
import { getAuth, getRedirectResult, onAuthStateChanged, signOut, updateProfile } from 'firebase/auth'
import Login, { catatPenggunaGoogle, pesanGalatGoogle } from './Login'
import { simpanPenjualan, simpanBarangMasuk, simpanOpname, simpanBarangBaru, simpanEditBarang, simpanKategoriBaru, simpanPengeluaran, ubahPengeluaran, hapusPengeluaran, simpanPeranPengguna, tandaiBarangMasukDiproses } from './stokService'
import { ringkasanStok, useBarangMasukMenunggu } from './notifikasi'
import { getCategoryMeta, useKategori, validasiKategori } from './kategori'
import { usePengeluaran, totalPengeluaran } from './pengeluaran'
import { LABEL_PERAN, MENUNGGU, PERAN, boleh, usePeran, useDaftarPengguna } from './peran'
import {
  useRingkasan,
  useTransaksiTerbaru,
  awalPeriode,
  kunciTanggal,
  jumlahRingkasan,
  kelompokRingkasan,
  produkTerlaris,
  ringkas,
  formatWaktu,
  waktuRelatif,
  kodeTrx,
  unduhCsv,
} from './laporan'
import {
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  PackagePlus,
  ClipboardCheck,
  BarChart3,
  Boxes,
  Search,
  Plus,
  Minus,
  Trash2,
  ChevronDown,
  Bell,
  Settings,
  ChevronRight,
  TrendingUp,
  WalletCards,
  PackageSearch,
  AlertTriangle,
  ArrowUpRight,
  Check,
  X,
  Menu,
  UserRound,
  ReceiptText,
  Pencil,
  UsersRound,
  ScanLine,
} from 'lucide-react'
import './style.css'

const format = n =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n)

// Sapaan sesuai jam: pagi (00-10), siang (11-14), sore (15-17), malam (18-23)
const sapaan = d => {
  const h = d.getHours()
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

// "Rani Aprillia" -> "RA"
const inisial = nama =>
  nama
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || '?'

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

// Foto produk: file di public/img/produk/<kode>.webp. Kalau tidak ada, tampilkan emoji.
function Foto({ id, icon, nama }) {
  const [gagal, setGagal] = useState(false)
  if (!id || gagal) return icon
  return (
    <img
      src={`/img/produk/${id}.webp`}
      alt={nama || ''}
      loading="lazy"
      onError={() => setGagal(true)}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        background: '#fff',
        borderRadius: 'inherit',
      }}
    />
  )
}

function App() {
  const [view, setView] = useState('dashboard'),
    [products, setProducts] = useState([]),
    [cart, setCart] = useState([]),
    [search, setSearch] = useState(''),
    [toast, setToast] = useState(''),
    [loading, setLoading] = useState(true),
    [user, setUser] = useState(null),
    [authReady, setAuthReady] = useState(false),
    [now, setNow] = useState(new Date()),
    [profilNama, setProfilNama] = useState(''),
    [editProfil, setEditProfil] = useState(false),
    [galatMasuk, setGalatMasuk] = useState('')

  // Peran dari akun login (users/{uid}), bukan dropdown manual
  const peran = usePeran(user)
  const role = peran.role

  // Lonceng notifikasi: daftar akun hanya dimuat untuk admin, barang masuk hanya
  // untuk admin/operator — keduanya mengikuti izin Firestore Rules per peran.
  const daftarPengguna = useDaftarPengguna(role === 'admin')
  const masuk = useBarangMasukMenunggu(role === 'admin' || role === 'operator')

  useEffect(() => {
    const unsub = onAuthStateChanged(getAuth(), u => {
      setUser(u)
      setProfilNama(u?.displayName || '')
      setAuthReady(true)
    })
    return unsub
  }, [])

  // Hasil signInWithRedirect (dipakai bila popup Google diblokir browser)
  // diproses sekali saat halaman dimuat: akun baru dicatat sebagai "menunggu",
  // dan galatnya (mis. email sudah terdaftar dengan kata sandi) ditampilkan
  // di halaman masuk.
  useEffect(() => {
    getRedirectResult(getAuth())
      .then(hasil => {
        if (hasil?.user) catatPenggunaGoogle(hasil.user)
      })
      .catch(err => setGalatMasuk(pesanGalatGoogle(err)))
  }, [])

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
    async function fetchBarang() {
      if (!db) {
        setLoading(false)
        return
      }
      try {
        const snap = await getDocs(query(collection(db, 'barang'), orderBy('nama')))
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
      } catch (err) {
        console.error('Error fetching barang from Firestore:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchBarang()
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

  const complete = async paid => {
    if (!cart.length) return notify('Pilih barang terlebih dahulu')
    try {
      await simpanPenjualan(cart, paid)
    } catch (err) {
      console.error('Gagal menyimpan transaksi:', err)
      return notify('Gagal menyimpan transaksi: ' + err.message)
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
  }

  if (!authReady) return <div style={{ padding: 24 }}>Memuat...</div>
  if (!user) return <Login galatAwal={galatMasuk} />

  const namaTampil = profilNama || user.email?.split('@')[0] || 'Pengguna'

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
      <aside className="sidebar">
        <div className="brand">
          {/* Sidebar penuh memakai logo lebar; sidebar lipat/HP memakai logo persegi 40px */}
          <img className="brand-wide" src="/img/logo-biber-wide.jpg" width="150" height="76" alt="Biber Food & Drink" />
          <img className="brand-mark" src="/img/logo-biber.jpg" width="40" height="40" alt="Biber Food & Drink" />
        </div>
        <div className="store">
          <div className="store-icon">🏪</div>
          <div>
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
                <button key={n.id} onClick={() => setView(n.id)} className={view === n.id ? 'active' : ''}>
                  <Icon size={19} />
                  {n.text}
                  {n.id === 'incoming' && masuk.data.length > 0 && <em>{masuk.data.length}</em>}
                </button>
              )
            })}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={() => setEditProfil(true)}>
            <Settings size={19} /> Pengaturan
          </button>
          <button onClick={() => signOut(getAuth())}>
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
      <main>
        <header>
          <div className="header-leading">
            <div className="mobile-menu">
              <Menu />
            </div>
            <img className="header-mark" src="/img/logo-biber.jpg" width="40" height="40" alt="Biber Food & Drink" />
          </div>
          <div className="header-title">
            <p className="crumb">
              Biber Food & Drink <ChevronRight size={14} /> {nav.find(x => x.id === view)?.text}
            </p>
            <h1>
              {view === 'dashboard'
                ? <>{`${sapaan(now)}, ${namaTampil.split(' ')[0]}!`} <span className="wave">👋</span></>
                : nav.find(x => x.id === view)?.text}
            </h1>
          </div>
          <div className="header-actions">
            <button className="date">
              {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{' '}
              <ChevronDown size={15} />
            </button>
            <Lonceng
              role={role}
              products={products}
              pengguna={daftarPengguna}
              masuk={masuk}
              setView={setView}
            />
            <button className="bell" title="Keluar dari akun" aria-label="Keluar" onClick={() => signOut(getAuth())}>
              <LogOut size={20} />
            </button>
            <span className="role-badge" title="Peran mengikuti akun yang login">
              {peran.loading ? 'Memuat peran...' : LABEL_PERAN[role]}
            </span>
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
        {view === 'dashboard' && boleh(role, 'dashboard') && <Dashboard products={products} setView={setView} />}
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

// Lonceng notifikasi: ringkasan stok (semua peran), akun menunggu (admin),
// barang masuk belum diproses (admin/operator). Tidak ada query DI luar data
// yang sudah dimuat App, kecuali `pergerakanStok` yang dibatasi 50 dokumen.
// Item diklik = pindah ke halaman terkait; klik di luar / Escape menutup panel.
function Lonceng({ role, products, pengguna, masuk, setView }) {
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

  return (
    <div className="bell-wrap" ref={wrap}>
      <button
        className="bell"
        aria-label="Notifikasi"
        aria-expanded={buka}
        onClick={() => setBuka(v => !v)}
      >
        <Bell size={20} />
        {total > 0 && <i />}
      </button>
      {buka && (
        <div className="notif-panel" role="dialog" aria-label="Notifikasi">
          <div className="notif-head">Notifikasi</div>
          {total === 0 && <p className="notif-empty">Tidak ada peringatan.</p>}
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

const dibanding = (a, b) =>
  b > 0
    ? `${a >= b ? '+' : '−'}${Math.abs(((a - b) / b) * 100).toFixed(1).replace('.', ',')}% dari kemarin`
    : 'Belum ada data kemarin'
const persen = (a, b) => (b > 0 ? ((a / b) * 100).toFixed(1).replace('.', ',') : '0')

function Dashboard({ products, setView }) {
  const dari = useMemo(() => awalPeriode('mingguan'), [])
  const ring = useRingkasan(dari)
  const terbaru = useTransaksiTerbaru(dari, 5)
  const low = products.filter(p => (p.stock ?? p.stok ?? 0) <= (p.min ?? p.batasMinimal ?? 0))

  const harian = useMemo(() => kelompokRingkasan(ring.data, 'mingguan', dari), [ring.data, dari])
  const hariIni = harian[harian.length - 1] || { omzet: 0, laba: 0 }
  const kemarin = harian[harian.length - 2] || { omzet: 0, laba: 0 }
  const dok = ring.data.find(d => d.tanggal === kunciTanggal(new Date())) || {}
  const terlaris = useMemo(() => produkTerlaris(ring.data, 4), [ring.data])

  const total7 = harian.reduce((s, h) => s + h.omzet, 0)
  const skala = Math.max(...harian.map(h => h.omzet), 0) || 300000
  const namaHari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  return (
    <section className="content">
      {ring.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat data laporan: {ring.error}</p>}
      <div className="stat-grid">
        <Stat icon={<WalletCards />} label="Omzet hari ini" value={format(hariIni.omzet)} delta={dibanding(hariIni.omzet, kemarin.omzet)} />
        <Stat
          icon={<TrendingUp />}
          label="Keuntungan hari ini"
          value={format(hariIni.laba)}
          delta={dibanding(hariIni.laba, kemarin.laba)}
          tone="purple"
        />
        <Stat
          icon={<ReceiptText />}
          label="Total transaksi"
          value={`${dok.transaksi || 0} transaksi`}
          delta={`${dok.item || 0} item terjual`}
          tone="blue"
        />
        <Stat
          icon={<PackageSearch />}
          label="Stok menipis"
          value={`${low.length} barang`}
          delta="Perlu diperiksa"
          tone="orange"
        />
      </div>
      <div className="dashboard-grid">
        <div className="card revenue">
          <div className="card-head">
            <div>
              <h3>Ringkasan penjualan</h3>
              <p>Performa penjualan 7 hari terakhir</p>
            </div>
            <button>
              Minggu ini <ChevronDown size={15} />
            </button>
          </div>
          <div className="chart">
            <div className="axis">
              {[skala, (skala * 2) / 3, skala / 3, 0].map((v, i) => (
                <span key={i}>{ringkas(v)}</span>
              ))}
            </div>
            <div className="bars">
              {harian.map((h, i) => (
                <div className="barcol" key={i} title={`${h.label}: ${format(h.omzet)}`}>
                  <div
                    style={{ height: Math.max((h.omzet / skala) * 100, h.omzet > 0 ? 3 : 0) + '%' }}
                    className={i === harian.length - 1 ? 'hot' : ''}
                  />
                  <small>{namaHari[h.tgl.getDay()]}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-total">
            <b>{format(total7)}</b>
            <span>Total 7 hari terakhir</span>
          </div>
        </div>
        <div className="card popular">
          <div className="card-head">
            <div>
              <h3>Produk terlaris</h3>
              <p>Berdasarkan jumlah terjual (7 hari)</p>
            </div>
          </div>
          {terlaris.length === 0 && <p style={{ color: 'var(--muted)', padding: 12 }}>Belum ada penjualan</p>}
          {terlaris.map((x, i) => {
            const p = products.find(q => q.id === x.kode)
            return (
              <div className="rank" key={x.kode}>
                <strong>{i + 1}</strong>
                <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p?.color || 'var(--merah-lembut)' }}>
                  <Foto id={x.kode} icon={p?.icon || '🍱'} nama={x.nama} />
                </div>
                <div>
                  <b>{x.nama}</b>
                  <span>{x.qty} terjual</span>
                </div>
                <em>{format(x.omzet)}</em>
              </div>
            )
          })}
        </div>
      </div>
      <div className="bottom-grid">
        <div className="card low-stock">
          <div className="card-head">
            <div>
              <h3>
                Stok perlu perhatian <span>{low.length}</span>
              </h3>
              <p>Barang di bawah batas minimum</p>
            </div>
            <button className="link" onClick={() => setView('opname')}>
              Kelola stok
            </button>
          </div>
          {low.map(p => (
            <div className="low-item" key={p.id}>
              <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
              </div>
              <b>{p.name || p.nama}</b>
              <span>
                Sisa <strong>{p.stock ?? p.stok ?? 0} {p.unit || 'pcs'}</strong> · Min.{' '}
                {p.min ?? p.batasMinimal ?? 0}
              </span>
              <AlertTriangle size={19} />
            </div>
          ))}
        </div>
        <div className="card activity">
          <h3>Aktivitas terbaru</h3>
          {terbaru.data.length === 0 && <p style={{ color: 'var(--muted)' }}>Belum ada aktivitas</p>}
          {terbaru.data.slice(0, 3).map(t => (
            <div className="activity-row" key={t.id}>
              <div className="activity-icon i0">✓</div>
              <div>
                <b>
                  Transaksi {kodeTrx(t)} berhasil · {format(t.total ?? 0)}
                </b>
                <span>{waktuRelatif(t.waktu)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Stat({ icon, label, value, delta, tone = '' }) {
  return (
    <div className={'stat ' + tone}>
      <div className="stat-icon">{icon}</div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
        <span>
          {tone === 'orange' ? <AlertTriangle size={13} /> : <ArrowUpRight size={13} />} {delta}
        </span>
      </div>
    </div>
  )
}

// REV-008: pemindaian lewat kamera untuk barcode 1D (EAN-13, Code 128, dll)
// maupun 2D (QR). API BarcodeDetector hanya tersedia di sebagian browser
// (Chrome/Edge/Android). Scanner USB tetap bekerja tanpa modal ini.
function ScanKamera({ close, onKode }) {
  const video = useRef(null)
  const [pesan, setPesan] = useState('Menyiapkan kamera...')
  const [format, setFormat] = useState([])

  useEffect(() => {
    let stream = null
    let timer = null
    let selesai = false

    ;(async () => {
      if (!('BarcodeDetector' in window)) {
        setPesan('Browser ini belum mendukung pemindaian kamera. Pakai Chrome/Edge terbaru atau scanner USB.')
        return
      }
      try {
        setFormat(await window.BarcodeDetector.getSupportedFormats())
      } catch {
        setFormat([])
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      } catch (err) {
        setPesan('Kamera tidak dapat diakses: ' + err.message)
        return
      }
      video.current.srcObject = stream
      await video.current.play().catch(() => {})
      setPesan('Arahkan kamera ke barcode atau QR...')
      const det = new window.BarcodeDetector()
      timer = setInterval(async () => {
        if (selesai || !video.current) return
        try {
          const hasil = await det.detect(video.current)
          if (hasil.length) {
            selesai = true
            setPesan(`Terbaca ${hasil[0].format}: ${hasil[0].rawValue}`)
            onKode(hasil[0].rawValue)
          }
        } catch {
          // frame belum siap: coba lagi pada interval berikutnya
        }
      }, 400)
    })()

    return () => {
      selesai = true
      clearInterval(timer)
      if (stream) stream.getTracks().forEach(t => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Modal title="Scan barcode / QR dengan kamera" close={close}>
      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#111', minHeight: 190 }}>
        <video ref={video} playsInline muted style={{ width: '100%', display: 'block' }} />
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 13 }}>{pesan}</p>
      {format.length > 0 && (
        <p className="modal-note">Format yang didukung perangkat ini: {format.join(', ')}</p>
      )}
      <p className="modal-note">
        Barcode 2D hanya terbaca bila kamera/scanner mendukungnya (scanner USB 1D tidak bisa membaca QR).
      </p>
    </Modal>
  )
}

function POS({ products, cart, search, setSearch, addCart, changeQty, setCart, total, complete, notify }) {
  const [paid, setPaid] = useState(50000),
    [cat, setCat] = useState('Semua'),
    [scanKamera, setScanKamera] = useState(false)

  // REV-007: scanner USB bertindak seperti keyboard (mengetik kode lalu Enter).
  const produkDariKode = kode => {
    const c = String(kode || '').trim().toLowerCase()
    if (!c) return null
    return (
      products.find(
        x => String(x.barcode || '').toLowerCase() === c || String(x.kode || x.id).toLowerCase() === c
      ) || null
    )
  }

  const pindai = kode => {
    const p = produkDariKode(kode)
    if (!p) return notify(`Barcode ${kode} tidak dikenali`)
    addCart(p)
    notify(`${p.name || p.nama} masuk keranjang`)
  }

  // Tangkap ketikan scanner tanpa merebut kolom yang sedang fokus
  useEffect(() => {
    let buf = ''
    let timer = null
    const onKey = e => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === 'Enter') {
        if (buf) pindai(buf)
        buf = ''
        return
      }
      if (e.key.length === 1) {
        buf += e.key
        clearTimeout(timer)
        timer = setTimeout(() => {
          buf = ''
        }, 400)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      clearTimeout(timer)
    }
  })

  const categories = useMemo(() => {
    const list = ['Semua']
    const cats = new Set(products.map(p => p.category || p.kategori).filter(Boolean))
    cats.forEach(c => list.push(c))
    return list
  }, [products])

  const list = products.filter(p => {
    const pCat = p.category || p.kategori
    const pName = (p.name || p.nama || '').toLowerCase()
    const matchesCat = cat === 'Semua' || pCat === cat
    const matchesSearch = pName.includes(search.toLowerCase())
    return matchesCat && matchesSearch
  })

  return (
    <section className="pos-page">
      <div className="catalog">
        <div className="pos-tools">
          <div className="search">
            <Search size={19} />
            <input
              autoFocus
              placeholder="Cari nama atau kode barang..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && produkDariKode(search)) {
                  e.preventDefault()
                  pindai(search)
                  setSearch('')
                }
              }}
            />
          </div>
          <button className="scan" onClick={() => setScanKamera(true)}>
            <ScanLine size={17} /> Scan barcode
          </button>
        </div>
        <div className="chips">
          {categories.map(x => (
            <button onClick={() => setCat(x)} className={cat === x ? 'selected' : ''} key={x}>
              {x}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {list.map(p => (
            <button className="product" onClick={() => addCart(p)} key={p.id}>
              <div className="product-img" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
                <span>
                  {p.stock ?? p.stok ?? 0} {p.unit || 'pcs'}
                </span>
              </div>
              <b>{p.name || p.nama}</b>
              <small>{p.category || p.kategori}</small>
              <strong>{format(p.sell ?? p.hargaJual ?? 0)}</strong>
            </button>
          ))}
        </div>
      </div>
      <div className="checkout">
        <div className="checkout-head">
          <div>
            <h2>Pesanan baru</h2>
            <p>#{String(87).padStart(4, '0')} · Hari ini</p>
          </div>
          <button onClick={() => setCart([])} className="clear">
            <Trash2 size={17} /> Kosongkan
          </button>
        </div>
        <div className="cart">
          {cart.length === 0 ? (
            <div className="empty">
              <ShoppingBag size={34} />
              <b>Keranjang masih kosong</b>
              <span>Pilih barang dari katalog di samping</span>
            </div>
          ) : (
            cart.map(x => (
              <div className="cart-row" key={x.id}>
                <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: x.color }}>
                  <Foto id={x.id} icon={x.icon} nama={x.name || x.nama} />
                </div>
                <div className="cart-info">
                  <b>{x.name || x.nama}</b>
                  <span>{format(x.sell ?? x.hargaJual ?? 0)}</span>
                  <div className="qty">
                    <button onClick={() => changeQty(x.id, -1)}>
                      <Minus size={14} />
                    </button>
                    <strong>{x.qty}</strong>
                    <button onClick={() => changeQty(x.id, 1)}>
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <strong>{format((x.sell ?? x.hargaJual ?? 0) * x.qty)}</strong>
                <button className="remove" onClick={() => setCart(c => c.filter(i => i.id !== x.id))}>
                  <X size={16} />
                </button>
              </div>
            ))
          )}
        </div>
        <div className="payment">
          <div>
            <span>Subtotal</span>
            <b>{format(total)}</b>
          </div>
          <div>
            <span>Diskon</span>
            <b>Rp0</b>
          </div>
          <div className="total">
            <span>Total bayar</span>
            <b>{format(total)}</b>
          </div>
          <label>Uang diterima</label>
          <div className="cash">
            <span>Rp</span>
            <input type="number" value={paid} onChange={e => setPaid(Number(e.target.value))} />
          </div>
          <div className="change">
            <span>Kembalian</span>
            <b>{format(Math.max(0, paid - total))}</b>
          </div>
          <button className="pay" disabled={!cart.length || paid < total} onClick={() => complete(paid)}>
            Bayar & simpan <ChevronRight size={19} />
          </button>
          <p className="shortcut">
            Tekan <kbd>F9</kbd> untuk menyelesaikan pembayaran
          </p>
        </div>
      </div>
      {scanKamera && (
        <ScanKamera
          close={() => setScanKamera(false)}
          onKode={kode => {
            pindai(kode)
            setScanKamera(false)
          }}
        />
      )}
    </section>
  )
}

function Products({ products, setProducts, notify }) {
  const kategori = useKategori()
  const [query, setQuery] = useState('')
  const [show, setShow] = useState(false)
  const [edit, setEdit] = useState(null)
  const [duplikat, setDuplikat] = useState(null)
  const [kategoriBaru, setKategoriBaru] = useState('')
  const [form, setForm] = useState({
    name: '',
    category: 'Makanan',
    buy: '',
    sell: '',
    stock: '',
    min: '',
    unit: 'pcs',
    barcode: '',
  })

  const bukaTambah = () => {
    setEdit(null)
    setDuplikat(null)
    setForm({ name: '', category: 'Makanan', buy: '', sell: '', stock: '', min: '', unit: 'pcs', barcode: '' })
    setShow(true)
  }

  // REV-002: modal edit terisi data lama; simpan menimpa dokumen barang/{kode} yang sama
  const bukaEdit = p => {
    setEdit(p)
    setDuplikat(null)
    setForm({
      name: p.name || p.nama || '',
      category: p.category || p.kategori || 'Lainnya',
      buy: String(p.buy ?? p.hargaModal ?? 0),
      sell: String(p.sell ?? p.hargaJual ?? 0),
      stock: String(p.stock ?? p.stok ?? 0),
      min: String(p.min ?? p.batasMinimal ?? 0),
      unit: p.unit || 'pcs',
      barcode: p.barcode || '',
    })
    setShow(true)
  }

  const tutup = () => {
    setShow(false)
    setEdit(null)
    setDuplikat(null)
    setKategoriBaru('')
  }

  // REV-006: pengguna mengetik kategori sendiri, disimpan untuk semua perangkat
  const tambahKategori = async () => {
    const nama = kategoriBaru.trim()
    const pesan = validasiKategori(nama, kategori.daftar)
    if (pesan) return notify(pesan)
    try {
      await simpanKategoriBaru(nama)
    } catch (err) {
      console.error('Gagal menambah kategori:', err)
      return notify('Gagal menambah kategori: ' + err.message)
    }
    kategori.tambahLokal(nama)
    setForm(f => ({ ...f, category: nama }))
    setKategoriBaru('')
    notify(`Kategori ${nama} ditambahkan`)
  }

  const save = async () => {
    const nama = form.name.trim()
    if (!nama || !form.sell) return notify('Nama dan harga jual wajib diisi')

    if (!edit) {
      // Peringatkan bila nama sudah ada (tanpa membedakan huruf besar-kecil)
      const kembar = products.find(p => (p.name || p.nama || '').trim().toLowerCase() === nama.toLowerCase())
      if (kembar) return setDuplikat(kembar)
    }

    const data = {
      nama,
      kategori: form.category,
      hargaModal: +form.buy || 0,
      hargaJual: +form.sell || 0,
      batasMinimal: +form.min || 0,
      unit: form.unit || 'pcs',
      barcode: form.barcode.trim(),
    }
    try {
      if (edit) {
        await simpanEditBarang(edit.id, data)
        setProducts(ps =>
          ps.map(p =>
            p.id === edit.id
              ? {
                  ...p,
                  ...data,
                  name: nama,
                  category: data.kategori,
                  buy: data.hargaModal,
                  sell: data.hargaJual,
                  min: data.batasMinimal,
                }
              : p
          )
        )
        notify('Perubahan barang berhasil disimpan')
      } else {
        const kode = 'SKU-' + Date.now()
        const meta = getCategoryMeta(data.kategori)
        await simpanBarangBaru({ kode, ...data, stok: +form.stock || 0 })
        setProducts(ps => [
          {
            ...data,
            id: kode,
            kode,
            name: nama,
            category: data.kategori,
            buy: data.hargaModal,
            sell: data.hargaJual,
            stock: +form.stock || 0,
            min: data.batasMinimal,
            color: meta.color,
            icon: meta.icon,
          },
          ...ps,
        ])
        notify('Barang baru berhasil ditambahkan')
      }
    } catch (err) {
      console.error('Gagal menyimpan barang:', err)
      return notify('Gagal menyimpan barang: ' + err.message)
    }
    tutup()
  }

  return (
    <section className="content">
      <div className="page-actions">
        <div className="search wide">
          <Search size={19} />
          <input placeholder="Cari nama atau kode barang" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <button className="primary" onClick={bukaTambah}>
          <Plus size={18} /> Tambah barang
        </button>
      </div>
      <div className="card table-card">
        <table>
          <thead>
            <tr>
              <th>BARANG</th>
              <th>KATEGORI</th>
              <th>HARGA MODAL</th>
              <th>HARGA JUAL</th>
              <th>STOK</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products
              .filter(p => (p.name || p.nama || '').toLowerCase().includes(query.toLowerCase()))
              .map(p => {
                const stock = p.stock ?? p.stok ?? 0
                const min = p.min ?? p.batasMinimal ?? 0
                return (
                  <tr key={p.id} className="row-click" onClick={() => bukaEdit(p)}>
                    <td>
                      <div className="table-prod">
                        <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                          <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
                        </div>
                        <div>
                          <b>{p.name || p.nama}</b>
                          <span>
                            {p.kode || p.id} · {p.unit || 'pcs'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="tag">{p.category || p.kategori}</span>
                    </td>
                    <td>{format(p.buy ?? p.hargaModal ?? 0)}</td>
                    <td>
                      <b>{format(p.sell ?? p.hargaJual ?? 0)}</b>
                    </td>
                    <td>
                      <b>{stock}</b> / min {min}
                    </td>
                    <td>
                      <span className={stock <= min ? 'status low' : 'status'}>
                        {stock <= min ? 'Menipis' : 'Tersedia'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="edit-btn"
                        title="Edit barang"
                        onClick={e => {
                          e.stopPropagation()
                          bukaEdit(p)
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
      {show && (
        <Modal title={edit ? 'Edit data barang' : 'Tambah data barang'} close={tutup}>
          <div className="form-grid">
            {[
              ['name', 'Nama barang'],
              ['buy', 'Harga beli'],
              ['sell', 'Harga jual'],
              ...(edit ? [] : [['stock', 'Stok awal']]),
              ['min', 'Batas minimum'],
              ['unit', 'Satuan'],
              ['barcode', 'Barcode (opsional)'],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type={['buy', 'sell', 'stock', 'min'].includes(key) ? 'number' : 'text'}
                  value={form[key]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Jenis barang
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {kategori.daftar.map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="kategori-baru">
            <input
              placeholder="Kategori baru (mis. Frozen Food)"
              value={kategoriBaru}
              onChange={e => setKategoriBaru(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), tambahKategori())}
            />
            <button type="button" className="ghost" onClick={tambahKategori}>
              Tambah kategori
            </button>
          </div>
          {duplikat && (
            <div className="peringatan">
              <p>
                Barang <b>{duplikat.name || duplikat.nama}</b> sudah ada. Menambah barang baru akan membuat data
                duplikat.
              </p>
              <div>
                <button type="button" className="ghost" onClick={() => bukaEdit(duplikat)}>
                  Edit yang ada
                </button>
                <button type="button" className="ghost" onClick={() => setDuplikat(null)}>
                  Ubah nama
                </button>
              </div>
            </div>
          )}
          {edit && (
            <p className="modal-note">
              Stok tidak diubah dari form ini. Gunakan Barang Masuk atau Stok Opname bila stok berubah.
            </p>
          )}
          <button className="primary save" onClick={save}>
            {edit ? 'Simpan perubahan' : 'Simpan barang'}
          </button>
        </Modal>
      )}
    </section>
  )
}

function Incoming({ products, setProducts, notify, masuk }) {
  const [selected, setSelected] = useState(products[0]?.id || '')
  const [qty, setQty] = useState(12)
  const [hargaBeli, setHargaBeli] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const p = products.find(x => x.id === selected || x.id === +selected) || products[0] || {}

  const namaBarang = kode => products.find(x => x.id === kode)?.name || kode

  const tandai = async ids => {
    if (!ids.length) return
    setSibuk(true)
    try {
      await tandaiBarangMasukDiproses(ids)
    } catch (err) {
      setSibuk(false)
      console.error('Gagal menandai barang masuk:', err)
      return notify('Gagal menandai barang masuk: ' + err.message)
    }
    setSibuk(false)
    masuk.muatUlang()
    notify(`${ids.length} barang masuk ditandai sudah diproses`)
  }

  const save = async () => {
    if (!p.id) return notify('Pilih barang terlebih dahulu')
    if (!(Number(qty) > 0)) return notify('Jumlah masuk harus lebih dari 0')
    try {
      const harga = hargaBeli === '' ? p.buy ?? p.hargaModal ?? 0 : Number(hargaBeli)
      await simpanBarangMasuk(p.id, Number(qty), harga)
    } catch (err) {
      console.error('Gagal menyimpan barang masuk:', err)
      return notify('Gagal menyimpan barang masuk: ' + err.message)
    }
    setProducts(ps =>
      ps.map(x =>
        x.id === p.id
          ? {
              ...x,
              stock: (x.stock ?? x.stok ?? 0) + Number(qty),
              stok: (x.stok ?? x.stock ?? 0) + Number(qty),
            }
          : x
      )
    )
    notify(`${qty} ${p.unit || 'pcs'} ${p.name || p.nama} ditambahkan ke stok`)
  }

  return (
    <section className="content narrow">
      <div className="feature-title">
        <div className="feature-icon green">
          <PackagePlus />
        </div>
        <div>
          <h2>Catat barang masuk</h2>
          <p>Stok akan bertambah otomatis setelah disimpan.</p>
        </div>
      </div>
      <div className="card form-card">
        <label>
          Barang
          <select value={selected || p.id || ''} onChange={e => {
              setSelected(e.target.value)
              setHargaBeli('')
            }}>
            {products.map(x => (
              <option value={x.id} key={x.id}>
                {x.name || x.nama} — stok {x.stock ?? x.stok ?? 0} {x.unit || 'pcs'}
              </option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Jumlah masuk
            <input type="number" value={qty} onChange={e => setQty(e.target.value)} />
          </label>
          <label>
            Harga beli per unit
            <input
              type="number"
              value={hargaBeli === '' ? p.buy ?? p.hargaModal ?? 0 : hargaBeli}
              onChange={e => setHargaBeli(e.target.value)}
            />
          </label>
          <label>
            Supplier / sumber
            <input placeholder="Contoh: Pasar Antapani" />
          </label>
          <label>
            Tanggal penerimaan
            <input type="date" defaultValue="2026-11-05" />
          </label>
        </div>
        <label>
          Catatan
          <input placeholder="Nomor nota atau keterangan lain" />
        </label>
        <button className="primary save" onClick={save}>
          <PackagePlus size={18} /> Simpan barang masuk
        </button>
      </div>
      <div className="card table-card" style={{ marginTop: 18 }}>
        <div className="card-head">
          <div>
            <h3>Menunggu diproses</h3>
            <p>
              {masuk.loading
                ? 'Memuat data...'
                : masuk.data.length === 0
                  ? 'Semua barang masuk sudah diproses'
                  : `${masuk.data.length} barang masuk belum ditandai diproses`}
            </p>
          </div>
          {masuk.data.length > 0 && (
            <button className="ghost" disabled={sibuk} onClick={() => tandai(masuk.data.map(x => x.id))}>
              Tandai semua
            </button>
          )}
        </div>
        {masuk.error && <p style={{ color: 'var(--peringatan)', padding: '0 14px' }}>Gagal memuat: {masuk.error}</p>}
        <table>
          <thead>
            <tr>
              <th>WAKTU</th>
              <th>BARANG</th>
              <th>JUMLAH</th>
              <th>HARGA BELI</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {masuk.data.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--muted)' }}>
                  Belum ada barang masuk yang menunggu diproses
                </td>
              </tr>
            )}
            {masuk.data.map(x => (
              <tr key={x.id}>
                <td>{formatWaktu(x.waktu?.toDate ? x.waktu.toDate() : null)}</td>
                <td>
                  <b>{namaBarang(x.kode)}</b>
                </td>
                <td>
                  +{x.qty} {products.find(p2 => p2.id === x.kode)?.unit || 'pcs'}
                </td>
                <td>{format(x.hargaBeli || 0)}</td>
                <td>
                  <button className="ghost" disabled={sibuk} onClick={() => tandai([x.id])}>
                    Tandai diproses
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Opname({ products, setProducts, notify }) {
  const [physical, setPhysical] = useState({})
  const save = async () => {
    const daftar = products
      .filter(p => physical[p.id] !== undefined && physical[p.id] !== '')
      .map(p => ({
        kode: p.id,
        stokSistem: p.stock ?? p.stok ?? 0,
        stokFisik: Number(physical[p.id]),
      }))
    if (!daftar.length) return notify('Isi stok fisik minimal satu barang')
    try {
      await simpanOpname(daftar)
    } catch (err) {
      console.error('Gagal menyimpan opname:', err)
      return notify('Gagal menyimpan opname: ' + err.message)
    }
    setProducts(ps =>
      ps.map(x => {
        if (physical[x.id] === undefined || physical[x.id] === '') return x
        const val = Number(physical[x.id])
        return { ...x, stock: val, stok: val }
      })
    )
    notify('Stok opname berhasil disimpan')
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <ClipboardCheck />
        </div>
        <div>
          <h2>Stok opname</h2>
          <p>Masukkan jumlah fisik untuk mencocokkan stok di sistem.</p>
        </div>
        <button className="primary right" onClick={save}>
          <Check size={18} /> Selesaikan opname
        </button>
      </div>
      <div className="card table-card">
        <table>
          <thead>
            <tr>
              <th>BARANG</th>
              <th>STOK SISTEM</th>
              <th>STOK FISIK</th>
              <th>SELISIH</th>
              <th>KETERANGAN</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => {
              const stock = p.stock ?? p.stok ?? 0
              const actual = physical[p.id]
              const diff = actual === undefined ? null : Number(actual) - stock
              return (
                <tr key={p.id}>
                  <td>
                    <div className="table-prod">
                      <div className="prod-icon" style={{ position: 'relative', overflow: 'hidden', background: p.color }}>
                        <Foto id={p.id} icon={p.icon} nama={p.name || p.nama} />
                      </div>
                      <b>{p.name || p.nama}</b>
                    </div>
                  </td>
                  <td>
                    <b>
                      {stock} {p.unit || 'pcs'}
                    </b>
                  </td>
                  <td>
                    <input
                      className="stock-input"
                      type="number"
                      placeholder={stock}
                      value={actual ?? ''}
                      onChange={e => setPhysical({ ...physical, [p.id]: e.target.value })}
                    />
                  </td>
                  <td className={diff < 0 ? 'negative' : diff > 0 ? 'positive' : ''}>
                    {diff === null ? '—' : diff > 0 ? `+${diff}` : diff} {diff !== null && (p.unit || 'pcs')}
                  </td>
                  <td>{diff === null ? 'Belum dihitung' : diff === 0 ? 'Sesuai' : 'Perlu penyesuaian'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// REV-003: Biaya operasional di luar HPP (bensin, biaya pasar, dll).
function Expenses({ notify }) {
  const [periode, setPeriode] = useState('bulanan')
  const dari = useMemo(() => awalPeriode(periode), [periode])
  const list = usePengeluaran(dari)
  const [edit, setEdit] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ tanggal: kunciTanggal(new Date()), keterangan: '', nominal: '' })

  const total = totalPengeluaran(list.data)

  const simpan = async () => {
    const keterangan = form.keterangan.trim()
    const nominal = Math.round(Number(form.nominal))
    if (!form.tanggal) return notify('Tanggal wajib diisi')
    if (!keterangan) return notify('Keterangan wajib diisi')
    if (!(nominal > 0)) return notify('Nominal harus lebih dari 0')
    setSaving(true)
    try {
      if (edit) await ubahPengeluaran(edit.id, { tanggal: form.tanggal, keterangan, nominal })
      else await simpanPengeluaran({ tanggal: form.tanggal, keterangan, nominal })
    } catch (err) {
      console.error('Gagal menyimpan pengeluaran:', err)
      setSaving(false)
      return notify('Gagal menyimpan pengeluaran: ' + err.message)
    }
    setSaving(false)
    setEdit(null)
    setForm(f => ({ ...f, keterangan: '', nominal: '' }))
    list.muatUlang()
    notify(edit ? 'Pengeluaran berhasil diperbarui' : 'Pengeluaran berhasil dicatat')
  }

  const mulaiEdit = x => {
    setEdit(x)
    setForm({ tanggal: x.tanggal || kunciTanggal(new Date()), keterangan: x.keterangan || '', nominal: String(x.nominal || '') })
  }

  const hapus = async x => {
    if (!window.confirm(`Hapus pengeluaran "${x.keterangan}" sebesar ${format(x.nominal)}?`)) return
    try {
      await hapusPengeluaran(x.id)
    } catch (err) {
      console.error('Gagal menghapus pengeluaran:', err)
      return notify('Gagal menghapus pengeluaran: ' + err.message)
    }
    if (edit?.id === x.id) {
      setEdit(null)
      setForm(f => ({ ...f, keterangan: '', nominal: '' }))
    }
    list.muatUlang()
    notify('Pengeluaran dihapus')
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <WalletCards />
        </div>
        <div>
          <h2>Biaya operasional</h2>
          <p>Catat pengeluaran di luar harga pokok barang. Ikut mengurangi keuntungan bersih di Laporan.</p>
        </div>
        <div className="period">
          {[
            ['harian', 'Harian'],
            ['mingguan', 'Mingguan'],
            ['bulanan', 'Bulanan'],
            ['tahunan', 'Tahunan'],
          ].map(([k, t]) => (
            <button key={k} className={periode === k ? 'selected' : ''} onClick={() => setPeriode(k)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="card form-card">
        <div className="form-grid">
          <label>
            Tanggal
            <input type="date" value={form.tanggal} onChange={e => setForm({ ...form, tanggal: e.target.value })} />
          </label>
          <label>
            Keterangan
            <input
              placeholder="Contoh: bensin, biaya ke pasar"
              value={form.keterangan}
              onChange={e => setForm({ ...form, keterangan: e.target.value })}
            />
          </label>
          <label>
            Nominal (Rp)
            <input type="number" min="1" value={form.nominal} onChange={e => setForm({ ...form, nominal: e.target.value })} />
          </label>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="primary save" onClick={simpan} disabled={saving}>
            {saving ? 'Menyimpan...' : edit ? 'Simpan perubahan' : 'Simpan pengeluaran'}
          </button>
          {edit && (
            <button
              className="ghost"
              onClick={() => {
                setEdit(null)
                setForm(f => ({ ...f, keterangan: '', nominal: '' }))
              }}
            >
              Batal edit
            </button>
          )}
        </div>
      </div>
      {list.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat pengeluaran: {list.error}</p>}
      <div className="card table-card">
        <div className="card-head">
          <div>
            <h3>Rekap pengeluaran</h3>
            <p>
              {periode === 'harian' ? 'Hari ini' : periode === 'mingguan' ? '7 hari terakhir' : periode === 'bulanan' ? 'Bulan ini' : 'Tahun ini'} ·{' '}
              {list.data.length} catatan · total {format(total)}
            </p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>TANGGAL</th>
              <th>KETERANGAN</th>
              <th>DICATAT OLEH</th>
              <th>NOMINAL</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {list.data.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {list.loading ? 'Memuat data...' : 'Belum ada pengeluaran pada periode ini'}
                </td>
              </tr>
            )}
            {list.data.map(x => (
              <tr key={x.id}>
                <td>{new Date(x.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td>
                  <b>{x.keterangan}</b>
                </td>
                <td>{x.dibuatOleh || '-'}</td>
                <td>
                  <b>{format(x.nominal || 0)}</b>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="edit-btn" title="Edit pengeluaran" onClick={() => mulaiEdit(x)}>
                      <Pencil size={15} />
                    </button>
                    <button className="hapus-btn" title="Hapus pengeluaran" onClick={() => hapus(x)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Reports() {
  const [periode, setPeriode] = useState('harian')
  const sekarang = new Date()
  const dari = awalPeriode(periode, sekarang)
  const ring = useRingkasan(dari)
  const terbaru = useTransaksiTerbaru(dari, 20)

  const total = useMemo(() => jumlahRingkasan(ring.data), [ring.data])
  const laba = total.omzet - total.hpp
  const operasional = total.operasional || 0
  const bersih = laba - operasional
  const grafik = useMemo(
    () => kelompokRingkasan(ring.data, periode, dari, sekarang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ring.data, periode]
  )

  const tgl = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  const labelPeriode = periode === 'harian' ? tgl(sekarang) : `${tgl(dari)} – ${tgl(sekarang)}`

  const maks = Math.max(...grafik.map(g => g.omzet), 0)
  const titik = kunci =>
    grafik
      .map((g, i) => {
        const x = grafik.length > 1 ? (i / (grafik.length - 1)) * 600 : 300
        const y = 200 - (maks ? (Math.max(0, g[kunci]) / maks) * 180 : 0)
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join(' ')

  return (
    <section className="content">
      <div className="report-top">
        <div>
          <p className="eyebrow">PERIODE LAPORAN</p>
          <h2>{labelPeriode}</h2>
        </div>
        <div className="period">
          {[
            ['harian', 'Harian'],
            ['mingguan', 'Mingguan'],
            ['bulanan', 'Bulanan'],
            ['tahunan', 'Tahunan'],
          ].map(([k, t]) => (
            <button key={k} className={periode === k ? 'selected' : ''} onClick={() => setPeriode(k)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {ring.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat data laporan: {ring.error}</p>}
      <div className="stat-grid">
        <Stat
          icon={<WalletCards />}
          label="Total omzet"
          value={format(total.omzet)}
          delta={`${total.item} item · ${total.transaksi} transaksi`}
        />
        <Stat
          icon={<PackageSearch />}
          label="Harga pokok penjualan"
          value={format(total.hpp)}
          delta={`${persen(total.hpp, total.omzet)}% dari omzet`}
          tone="blue"
        />
        <Stat
          icon={<TrendingUp />}
          label="Keuntungan kotor"
          value={format(laba)}
          delta={`${persen(laba, total.omzet)}% margin`}
          tone="purple"
        />
        <Stat
          icon={<ReceiptText />}
          label="Keuntungan bersih"
          value={format(bersih)}
          delta={`Operasional ${format(operasional)}`}
          tone="orange"
        />
      </div>
      <div className="dashboard-grid report-grid">
        <div className="card revenue">
          <div className="card-head">
            <div>
              <h3>Omzet & keuntungan</h3>
              <p>{periode === 'harian' ? 'Perbandingan per jam' : periode === 'tahunan' ? 'Perbandingan per bulan' : 'Perbandingan per hari'}</p>
            </div>
            <div className="legend">
              <span />
              <b>Omzet</b>
              <span className="profit" />
              <b>Keuntungan</b>
            </div>
          </div>
          <div className="line-chart">
            {maks === 0 ? (
              <p style={{ color: 'var(--muted)', textAlign: 'center', paddingTop: 80 }}>
                {ring.loading ? 'Memuat data...' : 'Belum ada penjualan pada periode ini'}
              </p>
            ) : (
              <svg viewBox="0 0 600 220" preserveAspectRatio="none">
                <path d={titik('omzet')} fill="none" stroke="var(--merah)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
                <path d={titik('laba')} fill="none" stroke="#5f9c78" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
          </div>
          {grafik.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', padding: '6px 4px 0' }}>
              <span>{grafik[0].label}</span>
              <span>{grafik[Math.floor((grafik.length - 1) / 2)].label}</span>
              <span>{grafik[grafik.length - 1].label}</span>
            </div>
          )}
        </div>
        <div className="card finance">
          <h3>Rincian keuangan</h3>
          {[
            ['Penjualan kotor', format(total.omzet)],
            ['Diskon transaksi', format(0)],
            ['Harga pokok penjualan', `(${format(total.hpp)})`],
            ['Keuntungan kotor', format(laba)],
            ['Biaya operasional', `(${format(operasional)})`],
            ['Keuntungan bersih', format(bersih)],
          ].map((r, i, semua) => (
            <div className={i === semua.length - 1 ? 'finance-total' : ''} key={r[0]}>
              <span>{r[0]}</span>
              <b>{r[1]}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="card table-card">
        <div className="card-head">
          <div>
            <h3>Transaksi terbaru</h3>
            <p>20 transaksi terakhir pada periode terpilih</p>
          </div>
          <button
            className="link"
            onClick={() => unduhCsv(ring.data, `laporan-${periode}-${kunciTanggal(new Date())}.csv`)}
          >
            Unduh laporan
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>NO. TRANSAKSI</th>
              <th>WAKTU</th>
              <th>KASIR</th>
              <th>ITEM</th>
              <th>METODE</th>
              <th>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {terbaru.data.length === 0 && (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {terbaru.loading ? 'Memuat data...' : 'Belum ada transaksi'}
                </td>
              </tr>
            )}
            {terbaru.data.map(t => (
              <tr key={t.id}>
                <td>
                  <b>{kodeTrx(t)}</b>
                </td>
                <td>{formatWaktu(t.waktu)}</td>
                <td>{t.kasir || '-'}</td>
                <td>{(t.items || []).reduce((s, i) => s + (i.qty || 0), 0)} item</td>
                <td>
                  <span className="tag">{t.metode === 'tunai' || !t.metode ? 'Tunai' : t.metode}</span>
                </td>
                <td>
                  <b>{format(t.total ?? 0)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// REV-001: admin mengatur peran akun. Akun yang mendaftar sendiri berstatus
// "Menunggu" dan baru bisa dipakai setelah disetujui di sini. Peran ini yang
// dibaca aplikasi dan dipakai Firestore Rules, jadi tidak bisa diakali dari
// sisi tampilan.
function Pengguna({ notify, saya, daftar }) {
  const [draft, setDraft] = useState({})
  const jumlahMenunggu = daftar.data.filter(u => (u.role || MENUNGGU) === MENUNGGU).length

  // Baris akun menunggu default ke Operator supaya admin cukup menekan Setujui.
  const peranBaris = u => draft[u.id] || (PERAN.includes(u.role) ? u.role : 'operator')

  const simpan = async (u, pesan) => {
    const role = peranBaris(u)
    try {
      await simpanPeranPengguna(u.id, role)
    } catch (err) {
      console.error('Gagal mengubah peran:', err)
      return notify('Gagal mengubah peran: ' + err.message)
    }
    daftar.muatUlang()
    notify(`${pesan} ${u.nama || u.email}: ${LABEL_PERAN[role]}`)
  }

  return (
    <section className="content">
      <div className="feature-title">
        <div className="feature-icon purple">
          <UsersRound />
        </div>
        <div>
          <h2>Pengguna & peran</h2>
          <p>
            Peran menentukan menu yang bisa dibuka dan juga dibatasi di Firestore Rules.
            {jumlahMenunggu > 0 && ` ${jumlahMenunggu} akun menunggu persetujuan.`}
          </p>
        </div>
      </div>
      {daftar.error && <p style={{ color: 'var(--peringatan)' }}>Gagal memuat pengguna: {daftar.error}</p>}
      <div className="card table-card">
        <table>
          <thead>
            <tr>
              <th>NAMA</th>
              <th>EMAIL</th>
              <th>PERAN</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {daftar.data.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                  {daftar.loading ? 'Memuat data...' : 'Belum ada akun yang tercatat. Akun akan tercatat setelah mendaftar.'}
                </td>
              </tr>
            )}
            {daftar.data.map(u => {
              const role = peranBaris(u)
              const menunggu = (u.role || MENUNGGU) === MENUNGGU
              return (
                <tr key={u.id}>
                  <td>
                    <b>{u.nama || '-'}</b>
                    {u.id === saya && <span className="tag" style={{ marginLeft: 8 }}>Akun ini</span>}
                  </td>
                  <td>{u.email || '-'}</td>
                  <td>
                    <select value={role} onChange={e => setDraft({ ...draft, [u.id]: e.target.value })}>
                      {PERAN.map(p => (
                        <option value={p} key={p}>
                          {LABEL_PERAN[p]}
                        </option>
                      ))}
                    </select>
                    {menunggu && <span className="tag" style={{ marginLeft: 8 }}>Menunggu</span>}
                  </td>
                  <td>
                    {menunggu ? (
                      <button className="ghost" onClick={() => simpan(u, 'Akun disetujui sebagai')}>
                        Setujui
                      </button>
                    ) : (
                      <button className="ghost" disabled={role === u.role} onClick={() => simpan(u, 'Peran diubah menjadi')}>
                        Simpan
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12 }}>
        Akun baru mendaftar lewat halaman Daftar dan berstatus Menunggu: belum bisa membuka menu apa pun.
        Pilih peran lalu tekan Setujui untuk mengaktifkannya.
      </p>
    </section>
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
          onClick={() => signOut(getAuth())}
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
      await updateProfile(getAuth().currentUser, { displayName: bersih })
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

function Modal({ title, close, children }) {
  return (
    <div className="modal-back">
      <div className="modal">
        <button className="modal-x" onClick={close}>
          <X />
        </button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)