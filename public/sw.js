const CACHE = 'dineease-shell-v2'

function scopePath() {
  return new URL(self.registration.scope).pathname
}

self.addEventListener('install', (event) => {
  const base = scopePath()
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll([base, `${base}index.html`, `${base}manifest.webmanifest`, `${base}favicon.svg`]),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.pathname.includes('/api/')) return

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined)
        return response
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match(scopePath()))),
  )
})
