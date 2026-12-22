// Kolom barcode pada form barang: input teks + tombol scan kamera + peringatan
// bila barcode sudah dipakai barang lain.
import { ScanLine } from 'lucide-react'

export default function BarcodeField({ value, onChange, onScan, kodeBaru, kembarBarcode }) {
  return (
    <label className="barcode-field">
      Barcode (opsional)
      <div className="barcode-row">
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder="Ketik atau scan"
        />
        <button
          type="button"
          className="ghost"
          title="Scan barcode dengan kamera"
          onClick={onScan}
        >
          <ScanLine size={15} /> Scan
        </button>
      </div>
      {kembarBarcode && (
        <span className="barcode-warning">
          Barcode {kodeBaru} sudah dipakai <b>{kembarBarcode.name || kembarBarcode.nama}</b>.
        </span>
      )}
    </label>
  )
}
