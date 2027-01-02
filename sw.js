// 책마을 앱: keeps the app's own files on the phone so it opens fast and also without internet.
// Records themselves (the last copy and the ones waiting to be sent) are kept by index.html in IndexedDB.
const V = 'bookvillage-v17';
const FILES = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // server calls and fonts go straight to the network
  // network first, so a newly uploaded version shows up right away; the saved copy is used when offline or after 5 slow seconds
  const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  const live = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; });
  const slow = new Promise(res => setTimeout(res, 5000)).then(saved).then(r => r || live);
  e.respondWith(Promise.race([live, slow]).catch(() => saved().then(r => r || Response.error())));
});
