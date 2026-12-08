// Service Worker: guarda o app inteiro para funcionar offline.
const VERSION = 'brisa-v1.4.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/tone.js', 'vendor/mediabunny.min.mjs',
  'js/app.js', 'js/db.js', 'js/presets.js', 'js/ai.js',
  'js/audio/dsp.js', 'js/audio/nature.js', 'js/audio/nature-worker.js', 'js/audio/music.js', 'js/audio/engine.js', 'js/audio/wav.js', 'js/audio/timeline.js', 'js/audio/inst-defs.js', 'js/audio/instruments.js', 'js/audio/effects.js', 'js/video/vfx.js', 'js/audio/master.js',
  'js/video/analysis.js', 'js/video/background.js', 'js/video/visuals.js', 'js/video/export.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
