// Ne pas basculer une séance ouverte sur une nouvelle version.
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const store = await caches.open(version)
      await store.addAll(core.map((path) => new Request(path, { cache: 'reload' })))
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('elan-') && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request,
    u = new URL(req.url)
  if (u.pathname.startsWith('/api/')) return
  if (req.method !== 'GET' || u.origin !== location.origin) return
  event.respondWith(
    (async () => {
      const store = await caches.open(version)
      const cached = await store.match(
        req.mode === 'navigate' && u.pathname === '/' ? '/index.html' : u.pathname,
      )
      if (cached) return cached
      try {
        const response = await fetch(req)
        if (response.ok && u.pathname.startsWith('/food/'))
          await store.put(u.pathname, response.clone()).catch(() => {})
        return response
      } catch {
        if (req.destination === 'image')
          return new Response(
            '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#303338"/><text x="50%" y="45%" fill="white" text-anchor="middle" font-family="sans-serif">Photo hors connexion indisponible</text></svg>',
            { headers: { 'Content-Type': 'image/svg+xml' } },
          )
        return Response.error()
      }
    })(),
  )
})
