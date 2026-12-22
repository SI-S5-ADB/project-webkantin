// Unduh satu berkas dari Blob (dipakai Excel). Anchor sementara di DOM supaya
// klik "unduh" tetap sah di Safari/iOS dan Chrome Android.
export function unduhBerkas(blob, nama) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
