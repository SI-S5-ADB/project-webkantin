// Helper bersama yang dipakai App dan halaman-halaman (dimuat sekali).
import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, X } from 'lucide-react'

export const format = n =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n)

// Foto produk. Daftar memakai thumbnail 200px di public/img/produk/thumb/<kode>.webp
// (jauh lebih kecil); gambar asli dipakai bila `asli` diminta (tampilan besar).
// Kalau file tidak ada, tampilkan emoji.
export function Foto({ id, icon, nama, asli = false, ukuran = 200 }) {
  const [gagal, setGagal] = useState(false)
  if (!id || gagal) return icon
  return (
    <img
      src={`/img/produk/${asli ? '' : 'thumb/'}${id}.webp`}
      alt={nama || ''}
      width={ukuran}
      height={ukuran}
      loading="lazy"
      decoding="async"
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

// Potong kode panjang supaya pesan/toast tidak membanjiri layar HP (maks 24 karakter).
export const pendekKode = kode => {
  const teks = String(kode || '')
  return teks.length > 24 ? teks.slice(0, 24) + '...' : teks
}

export function Modal({ title, close, children, className = '' }) {
  return (
    <div className={'modal-back' + (className ? ' ' + className : '')}>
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

export const dibanding = (a, b) =>
  b > 0
    ? `${a >= b ? '+' : '−'}${Math.abs(((a - b) / b) * 100).toFixed(1).replace('.', ',')}% dari kemarin`
    : 'Belum ada data kemarin'

export const persen = (a, b) => (b > 0 ? ((a / b) * 100).toFixed(1).replace('.', ',') : '0')

export function Stat({ icon, label, value, delta, tone = '' }) {
  return (
    <div className={'stat ' + tone}>
      <div className="stat-icon" aria-hidden="true">{icon}</div>
      <div>
        <p>{label}</p>
        {/* Nilai bukan heading: kartu statistik dibaca sebagai label + nilai. */}
        <p className="stat-value">{value}</p>
        <span>
          {tone === 'orange' ? <AlertTriangle size={13} /> : <ArrowUpRight size={13} />} {delta}
        </span>
      </div>
    </div>
  )
}
