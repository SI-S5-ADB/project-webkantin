// Routing halaman: satu komponen lazy per halaman + catatan memuat + akses ditolak.
import { Suspense, lazy } from 'react'
import { boleh } from '../peran'
import AksesDitolak from './AksesDitolak'
import ErrorBoundary from './ErrorBoundary'

const Dashboard = lazy(() => import('../pages/dashboard'))
const POS = lazy(() => import('../pages/pos'))
const Riwayat = lazy(() => import('../pages/riwayat'))
const Products = lazy(() => import('../pages/products'))
const Incoming = lazy(() => import('../pages/incoming'))
const Opname = lazy(() => import('../pages/opname'))
const Expenses = lazy(() => import('../pages/expenses'))
const Reports = lazy(() => import('../pages/reports'))
const Pengguna = lazy(() => import('../pages/users'))
const Pengaturan = lazy(() => import('../pages/pengaturan'))

export default function Halaman({
  view,
  role,
  setView,
  loading,
  products,
  setProducts,
  cart,
  search,
  setSearch,
  addCart,
  changeQty,
  setCart,
  total,
  complete,
  notify,
  masuk,
  tanggal,
  daftarPengguna,
  user,
  namaTampil,
  setProfilNama,
  suara,
}) {
  return (
    <>
      {loading && <div style={{ padding: '16px 28px', color: '#666', fontSize: 14 }}>Memuat data produk...</div>}
      {!boleh(role, view) && <AksesDitolak role={role} setView={setView} />}
      <Suspense fallback={<div style={{ padding: 24, color: 'var(--muted)' }}>Memuat halaman...</div>}>
        {/* key={view}: pindah menu otomatis mengosongkan error halaman sebelumnya */}
        <ErrorBoundary key={view} onPulih={() => setView('dashboard')}>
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
        {view === 'riwayat' && boleh(role, 'riwayat') && <Riwayat role={role} />}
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
        {view === 'reports' && boleh(role, 'reports') && (
          <Reports role={role} namaTampil={namaTampil} daftarPengguna={daftarPengguna} />
        )}
        {view === 'users' && boleh(role, 'users') && (
          <Pengguna notify={notify} saya={user.uid} daftar={daftarPengguna} />
        )}
        {view === 'pengaturan' && boleh(role, 'pengaturan') && (
          <Pengaturan
            user={user}
            role={role}
            namaAwal={namaTampil}
            setNama={setProfilNama}
            notify={notify}
            suara={suara}
          />
        )}
        </ErrorBoundary>
      </Suspense>
    </>
  )
}
