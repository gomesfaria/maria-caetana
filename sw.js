/* Guarda a app no telemóvel para abrir sem internet. Mude a VERSAO a cada atualização. */
const VERSAO = 'mc-v1';
const BASE = ['./', 'index.html', 'shim.js', 'firebase-config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  /* os dados vão sempre ao Firebase (que tem a sua própria cópia offline) */
  if (/googleapis\.com$|firebaseio\.com$|firebaseapp\.com$/.test(u.hostname) && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  if (u.origin === location.origin) {
    /* a app: tenta a versão nova, e sem internet usa a guardada */
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(VERSAO).then(k => k.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }
  /* bibliotecas e letras de outros sites: guardadas depois da primeira vez */
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(VERSAO).then(k => k.put(r, c)); return res; })));
});
