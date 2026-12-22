// Toast singkat di pojok kanan bawah (pesan hilang otomatis setelah 3,5 detik).
import { useState } from 'react'

export function useToast() {
  const [toast, setToast] = useState('')

  const notify = t => {
    setToast(t)
    setTimeout(() => setToast(''), 3500)
  }

  return { toast, notify }
}
