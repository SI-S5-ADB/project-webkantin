// Service worker: aplikasi tetap bisa dibuka walau internet putus.
// - Navigasi: jaringan dulu (supaya versi terbaru menang), fallback ke cache.
// - Aset ber-hash (/assets/**), font, dan gambar: cache dulu.
// Versi cache dinaikkan setiap kali strategi berubah agar cache lama dibuang.
const VERSI = 'biber-v2'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/img/logo-biber.jpg', '/img/icon-192.png']

// Hanya respons utuh yang boleh masuk cache. Respons 206 (Range request, dipakai
// pemutar audio/font di sebagian browser) dan respons opaque/redirect tidak bisa
// di-cache dan akan melempar TypeError.
const bisaDiCache = res => res && res.status === 200 && res.type !== 'opaque'

const simpan = (kunci, res) => {
  if (!bisaDiCache(res)) return
  const salinan = res.clone()
  caches.open(VERSI).then(c => c.put(kunci, salinan)).catch(() => {})
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(VERSI)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSI).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  // Hanya aset milik aplikasi; Firestore/Auth/Google tetap lewat jaringan.
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          simpan('/index.html', res)
          return res
        })
        .catch(() => caches.match('/index.html'))
    )
    return
  }

  const asetTetap = /^\/(assets|fonts|img|sound)\//.test(url.pathname)
  if (!asetTetap) return

  // Permintaan sebagian (Range) tetap dilayani jaringan, tidak disentuh cache:
  // menyimpan 206 ditolak Cache API dan memunculkan error di console.
  if (req.headers.has('range')) return

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit
      return fetch(req).then(res => {
        simpan(req, res)
        return res
      })
    })
  )
})
