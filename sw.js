// Offline support. Page and code: network first, so updates arrive. Big tracker files: cache first.
const CACHE = 'sthira-v6'
const CORE = ['./', 'index.html', 'coach.js', 'hi.js', 'steady.js', 'figures.js', 'manifest.webmanifest', 'icons/icon-192.png']
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())) })
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) } return res }
  if (/\/(vendor|model|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(keep)))
  } else {
    e.respondWith(fetch(req).then(keep).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))))
  }
})
