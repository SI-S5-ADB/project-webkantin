// Toast singkat di pojok kanan bawah.
import { Check } from 'lucide-react'

export default function Toast({ pesan }) {
  return (
    <div className="toast" style={{ zIndex: 9999 }}>
      <Check size={18} />
      {pesan}
    </div>
  )
}
