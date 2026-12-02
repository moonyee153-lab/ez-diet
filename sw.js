// 네트워크 우선, 실패하면 캐시: 업데이트는 바로 반영되고 오프라인에서도 앱은 열려요.
const CACHE = 'ez-v2'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || !(u.origin === location.origin || u.host === 'cdn.jsdelivr.net')) return
  e.respondWith(
    fetch(u.origin === location.origin && e.request.mode !== 'navigate' ? new Request(e.request, { cache: 'no-cache' }) : e.request) // 앱 파일은 늘 최신인지 확인해요
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  )
})
