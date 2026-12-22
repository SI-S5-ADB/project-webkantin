import { useState, useEffect, useMemo, useRef } from 'react'
import { format, Foto, Modal } from '../ui'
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

export default function POS({ products, cart, search, setSearch, addCart, changeQty, setCart, total, complete, notify }) {
  const [paid, setPaid] = useState(''), // kosong sampai kasir mengetik
    [cat, setCat] = useState('Semua'),
    [scanKamera, setScanKamera] = useState(false),
    [sheet, setSheet] = useState(false)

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

  const uang = Number(paid) || 0
  const cukup = total > 0 && uang >= total

  // Keranjang dikosongkan (atau transaksi selesai): uang diterima ikut kosong.
  useEffect(() => {
    if (!cart.length) {
      setPaid('')
      setSheet(false)
    }
  }, [cart.length])

  const bayar = async () => {
    if (!cart.length || uang < total) return
    const berhasil = await complete(uang)
    if (berhasil) {
      setPaid('')
      setSheet(false)
    }
  }

  // F9 menyelesaikan pembayaran, sama seperti tombol "Bayar & simpan".
  useEffect(() => {
    const siap = cart.length > 0 && uang >= total
    const onF9 = e => {
      if (e.key !== 'F9') return
      e.preventDefault()
      if (siap) bayar()
    }
    window.addEventListener('keydown', onF9)
    return () => window.removeEventListener('keydown', onF9)
  })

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
      <div className={'checkout' + (sheet ? ' buka' : '')}>
        <div className="checkout-head">
          <div>
            <h2>Pesanan baru</h2>
            <p>#{String(87).padStart(4, '0')} · Hari ini</p>
          </div>
          <button onClick={() => setCart([])} className="clear">
            <Trash2 size={17} /> Kosongkan
          </button>
          <button className="sheet-x" onClick={() => setSheet(false)} aria-label="Tutup keranjang">
            <X size={17} />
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
            <input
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
