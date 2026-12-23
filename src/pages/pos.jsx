import { lazy, Suspense, useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { format, Foto, pendekKode } from '../ui'
import { METODE_BAYAR } from '../metode'
import { hanyaAktif } from '../barang'
import KartuBarang from '../components/KartuBarang'
import Struk from '../components/Struk'
import { useToko } from '../hooks/usePengaturan'
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  ChevronRight,
  X,
  ScanLine,
} from 'lucide-react'

// Kamera (dan pustaka pemindainya) baru dimuat saat tombol Scan barcode diklik.
const ScanKamera = lazy(() => import('../ScanKamera'))

// Sama dengan labelMetode di laporan, tapi label pendek untuk tombol kasir.
const LABEL_PENDEK = { tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer', kartu: 'Kartu' }
const METODE = METODE_BAYAR.map(id => ({ id, label: LABEL_PENDEK[id] }))

export default function POS({ products, cart, search, setSearch, addCart, changeQty, setCart, total, complete, notify }) {
  const toko = useToko()
  const [paid, setPaid] = useState(''), // kosong sampai kasir mengetik
    [metode, setMetode] = useState('tunai'),
    [cat, setCat] = useState('Semua'),
    [scanKamera, setScanKamera] = useState(false),
    [sheet, setSheet] = useState(false),
    [batas, setBatas] = useState(24),
    [struk, setStruk] = useState(null)

  // Barang nonaktif tidak boleh muncul di Kasir, termasuk lewat scan barcode.
  const produkAktif = useMemo(() => hanyaAktif(products), [products])

  // REV-007: scanner USB bertindak seperti keyboard (mengetik kode lalu Enter).
  const produkDariKode = useCallback(
    kode => {
      const c = String(kode || '').trim().toLowerCase()
      if (!c) return null
      return (
        produkAktif.find(
          x => String(x.barcode || '').toLowerCase() === c || String(x.kode || x.id).toLowerCase() === c
        ) || null
      )
    },
    [produkAktif]
  )

  const pindai = useCallback(
    kode => {
      const p = produkDariKode(kode)
      if (!p) {
        notify(`Barcode ${pendekKode(kode)} tidak dikenali`)
        return false
      }
      addCart(p)
      notify(`${p.name || p.nama} masuk keranjang`)
      return true
    },
    [produkDariKode, addCart, notify]
  )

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
    const cats = new Set(produkAktif.map(p => p.category || p.kategori).filter(Boolean))
    cats.forEach(c => list.push(c))
    return list
  }, [produkAktif])

  const uang = Number(paid) || 0
  const tunai = metode === 'tunai'
  // Non-tunai dibayar pas (QRIS/transfer/kartu): tidak perlu uang diterima.
  const cukup = total > 0 && (tunai ? uang >= total : true)

  // Keranjang dikosongkan (atau transaksi selesai): uang diterima ikut kosong.
  useEffect(() => {
    if (!cart.length) {
      setPaid('')
      setSheet(false)
    }
  }, [cart.length])

  const bayar = async () => {
    if (!cart.length || !cukup) return
    const hasil = await complete(tunai ? uang : total, metode)
    if (hasil) {
      setPaid('')
      setSheet(false)
      setStruk(hasil)
    }
  }

  // F9 menyelesaikan pembayaran, sama seperti tombol "Bayar & simpan".
  useEffect(() => {
    const siap = cart.length > 0 && cukup
    const onF9 = e => {
      if (e.key !== 'F9') return
      e.preventDefault()
      if (siap) bayar()
    }
    window.addEventListener('keydown', onF9)
    return () => window.removeEventListener('keydown', onF9)
  })

  // Pencarian & chip kategori menyaring SELURUH data; render dibatasi 24 kartu
  // pertama dan ditambah saat discroll atau lewat tombol "Muat lebih banyak".
  const list = useMemo(
    () =>
      produkAktif.filter(p => {
        const pCat = p.category || p.kategori
        const pName = (p.name || p.nama || '').toLowerCase()
        const matchesCat = cat === 'Semua' || pCat === cat
        const matchesSearch = pName.includes(search.toLowerCase())
        return matchesCat && matchesSearch
      }),
    [produkAktif, cat, search]
  )
  const tampil = useMemo(() => list.slice(0, batas), [list, batas])
  const adaLagi = list.length > tampil.length
  const ujung = useRef(null)
  const pilihBarang = useCallback(p => addCart(p), [addCart])

  // Filter berubah: kembali ke 24 kartu pertama.
  useEffect(() => {
    setBatas(24)
  }, [cat, search])

  // Muat lagi otomatis saat ujung katalog terlihat.
  useEffect(() => {
    if (!adaLagi || !ujung.current) return
    const io = new IntersectionObserver(
      es => {
        if (es[0].isIntersecting) setBatas(b => b + 24)
      },
      { rootMargin: '240px' }
    )
    io.observe(ujung.current)
    return () => io.disconnect()
  }, [adaLagi, tampil.length])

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
          {tampil.map(p => (
            <KartuBarang key={p.id} produk={p} onPilih={pilihBarang} />
          ))}
        </div>
        <div className="daftar-lagi" ref={ujung}>
          {adaLagi && (
            <button type="button" className="ghost" onClick={() => setBatas(b => b + 24)}>
              Muat lebih banyak ({list.length - tampil.length} lagi)
            </button>
          )}
        </div>
      </div>
      <div className={'checkout' + (sheet ? ' buka' : '')}>
        <div className="checkout-head">
          <div>
            <h2>Pesanan baru</h2>
            <p>Hari ini</p>
          </div>
          <button onClick={() => setCart([])} className="clear">
            <Trash2 size={17} /> Kosongkan
          </button>
          <button className="sheet-x" onClick={() => setSheet(false)} aria-label="Tutup keranjang">
            <X size={17} />
          </button>
        </div>
        <div className="cart" role="region" aria-label="Keranjang" tabIndex={0}>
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
          <span className="payment-label">Metode bayar</span>
          <div className="metode" role="group" aria-label="Metode bayar">
            {METODE.map(m => (
              <button
                type="button"
                key={m.id}
                className={metode === m.id ? 'selected' : ''}
                aria-pressed={metode === m.id}
                onClick={() => setMetode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          {tunai ? (
            <>
              <label htmlFor="uang-diterima">Uang diterima</label>
              <div className="cash">
                <span>Rp</span>
                <input
                  id="uang-diterima"
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={paid}
                  onChange={e => setPaid(e.target.value)}
                />
              </div>
              {cukup && (
                <div className="change">
                  <span>Kembalian</span>
                  <b>{format(uang - total)}</b>
                </div>
              )}
            </>
          ) : (
            <p className="bayar-pas">
              Dibayar pas lewat {METODE.find(m => m.id === metode)?.label} — tidak ada kembalian.
            </p>
          )}
          <button className="pay" disabled={!cukup} onClick={bayar}>
            Bayar & simpan <ChevronRight size={19} />
          </button>
          <p className="shortcut">
            Tekan <kbd>F9</kbd> untuk menyelesaikan pembayaran
          </p>
        </div>
      </div>
      {sheet && <div className="sheet-back" onClick={() => setSheet(false)} />}
      <div className="cart-bar">
        <div className="cart-bar-info">
          <b>{cart.length} item</b>
          <span>{format(total)}</span>
        </div>
        <button onClick={() => setSheet(true)}>
          Lihat keranjang <ChevronRight size={16} />
        </button>
      </div>
      {struk && <Struk trx={struk} toko={toko.data || {}} onTutup={() => setStruk(null)} />}
      {scanKamera && (
        <Suspense fallback={<div className="scan-loading">Menyiapkan kamera...</div>}>
          <ScanKamera close={() => setScanKamera(false)} onKode={pindai} />
        </Suspense>
      )}
    </section>
  )
}
