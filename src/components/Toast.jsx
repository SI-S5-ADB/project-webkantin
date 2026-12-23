// Toast singkat di pojok kanan bawah. role=status + aria-live supaya pembaca
// layar mengumumkan pesan tanpa memindahkan fokus.
import { Check } from 'lucide-react'

export default function Toast({ pesan }) {
  return (
    <div className="toast" role="status" aria-live="polite" aria-atomic="true" style={{ zIndex: 9999 }}>
      <Check size={18} aria-hidden="true" />
      {pesan}
    </div>
  )
}
