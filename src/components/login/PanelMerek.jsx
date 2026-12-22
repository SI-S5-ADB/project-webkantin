// Panel promosi di kanan kartu login (hanya desktop >=768px).
import { Check } from 'lucide-react'

export default function PanelMerek() {
  return (
    <aside className="masuk-panel">
      <img src="/img/logo-biber-wide.jpg" width="150" height="76" alt="Biber Food & Drink" />
      <div>
        <h2>Kelola kantin lebih mudah</h2>
        <p>Satu aplikasi untuk kasir, stok, dan laporan harian.</p>
      </div>
      <ul>
        <li>
          <Check size={17} aria-hidden="true" />
          <div>
            <b>Kasir cepat</b>
            <span>Total dan kembalian dihitung otomatis</span>
          </div>
        </li>
        <li>
          <Check size={17} aria-hidden="true" />
          <div>
            <b>Stok terpantau</b>
            <span>Peringatan stok menipis dan barang masuk</span>
          </div>
        </li>
        <li>
          <Check size={17} aria-hidden="true" />
          <div>
            <b>Laporan otomatis</b>
            <span>Omzet, biaya operasional, dan laba bersih</span>
          </div>
        </li>
      </ul>
    </aside>
  )
}
