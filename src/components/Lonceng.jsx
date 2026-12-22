// Lonceng notifikasi: ringkasan stok (semua peran), akun menunggu (admin),
// barang masuk belum diproses (admin/operator). Tidak ada query DI luar data
// yang sudah dimuat App, kecuali `pergerakanStok` yang dibatasi 50 dokumen.
// Item diklik = pindah ke halaman terkait; klik di luar / Escape menutup panel.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Bell, PackagePlus, UsersRound, Volume2, VolumeX } from 'lucide-react'
import { MENUNGGU, boleh } from '../peran'
import { ringkasanStok } from '../notifikasi'

export default function Lonceng({ role, products, pengguna, masuk, setView, goyang, sorotan, belumDibaca, tandaiDibaca, bersihkan, suara }) {
  const [buka, setBuka] = useState(false)
  const wrap = useRef(null)
  const stok = useMemo(() => ringkasanStok(products), [products])
  // Isi lonceng per peran:
  // - admin: stok menipis + akun menunggu + barang masuk
  // - operator: stok menipis + barang masuk (5 terakhir)
  // - kasir: hanya stok menipis
  // "menunggu" tidak pernah sampai ke sini (App menampilkan halaman tunggu).
  const bolehAkun = role === 'admin'
  const bolehMasuk = role === 'admin' || role === 'operator'
  const menunggu = bolehAkun ? pengguna.data.filter(u => (u.role || MENUNGGU) === MENUNGGU).length : 0
  const masukBelum = bolehMasuk ? masuk.data.length : 0
  const masukTeratas = useMemo(() => {
    if (!bolehMasuk) return []
    const nama = new Map(products.map(p => [p.id, p.name || p.nama]))
    return masuk.data.slice(0, 5).map(x => ({
      id: x.id,
      kode: x.kode,
      nama: nama.get(x.kode) || x.kode,
      qty: x.qty ?? 0,
      unit: 'pcs',
    }))
  }, [bolehMasuk, masuk.data, products])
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
                {masukTeratas.map(x => (
                  <small key={x.id}>
                    {x.nama} · +{x.qty} {x.unit}
                  </small>
                ))}
                {masukBelum > masukTeratas.length && (
                  <small>{masukBelum - masukTeratas.length} lainnya · Buka Barang Masuk untuk menandai</small>
                )}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
