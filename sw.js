// BibleTalk Arena — fonctionnement hors connexion (actif quand l'application est servie en http/https)
const CACHE = 'bta-v13';
const BIBLE_CACHE = 'bta-bible'; // passages bibliques téléchargés : conservés entre les versions
const FILES = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/refs.js', 'js/ages.js', 'js/themes.js', 'js/content2.js', 'js/content3.js', 'js/session.js', 'js/app.js', 'js/bible.js', 'js/net.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
const LIBS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)
  .then(() => Promise.all(LIBS.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => { })))))
  .then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== BIBLE_CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

// Réseau d'abord (avec délai court), sinon copie locale : toujours à jour en ligne, toujours disponible hors ligne
const withTimeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(r => { clearTimeout(t); res(r); }, err => { clearTimeout(t); rej(err); }); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || /peerjs/.test(u.hostname) || u.hostname === 'api.getbible.net') return; // temps réel et Bible : gérés par l'application
  if (u.origin !== location.origin && !LIBS.includes(req.url)) return;
  const nav = req.mode === 'navigate';
  // « no-cache » : on revalide toujours auprès du serveur (mises à jour visibles tout de suite)
  // (une requête de navigation ne peut pas être recopiée avec des options : on repart de son URL)
  const net = u.origin !== location.origin ? fetch(req) : fetch(nav ? req.url : req, { cache: 'no-cache' });
  e.respondWith(withTimeout(net, nav ? 3500 : 5000).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(nav ? 'index.html' : req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: nav }).then(m => m || (nav ? caches.match('index.html') : Response.error()))));
});
