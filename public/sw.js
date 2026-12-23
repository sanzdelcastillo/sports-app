/* Pitchside service worker: opens without a connection, never serves yesterday's app when there is one.
   Pages: network first, the saved page when offline.
   Built files (/assets/*, fonts included) and icons: saved copy first, because their names change when they do.
   Everything else, scores and channels above all: straight to the network. */
const VERSION = 'ps-v2'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg']
/** Files from older versions of the app pile up here; keep only the most recent. */
const MAX_FILES = 80

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function keep(request, response) {
  const cache = await caches.open(VERSION)
  await cache.put(request, response)
  const files = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith('/assets/'))
  await Promise.all(files.slice(0, Math.max(0, files.length - MAX_FILES)).map((r) => cache.delete(r)))
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Server answers are never saved here. That includes calendar files, which open as pages of their own.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // The pages for search engines are not the app: saved as its page they would open in its place without a connection.
  if (/^\/(soccer|futbol)(\/|$)|^\/(robots\.txt|sitemap\.xml)$/.test(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const isPage = res.ok && (res.headers.get('content-type') || '').includes('text/html')
          if (isPage) event.waitUntil(keep('/index.html', res.clone()))
          return res
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            // A file from an older version answers with the app's page instead; saving that would break it for good.
            const isFile = res.ok && !(res.headers.get('content-type') || '').includes('text/html')
            if (isFile) event.waitUntil(keep(request, res.clone()))
            return res
          }),
      ),
    )
  }
})
