/* Offline-Speicher (Service Worker) für Hantelbuch.
   Die App-Dateien werden beim Installieren gespeichert, damit die App auch ohne Internet startet.
   Bei jeder neuen Version VERSION erhöhen – das Build-Skript setzt sie automatisch. */
const VERSION = '20261206-093125';
const CACHE = 'hantelbuch-' + VERSION;
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hantelbuch-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Schriften von Google: einmal laden, danach aus dem Speicher
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit ||
      fetch(req).then(res => { c.put(req, res.clone()); return res }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;

  // Seite selbst: zuerst aus dem Netz (damit Updates ankommen), ohne Netz aus dem Speicher
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Alles andere: aus dem Speicher, sonst Netz
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
