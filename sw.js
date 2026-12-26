// 離線快取。VERSION 與 FILES 由 tools/release.py 產生，修改網站後請重新執行。
const VERSION = '60c42dd508';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './fonts/kuan.woff2',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './icons/maskable-512.png',
  './js/audio.js',
  './js/data/units.js',
  './js/kit.js',
  './js/main.js',
  './js/people.js',
  './js/slicer.js',
  './js/speech.js',
  './js/stage.js',
  './js/stations/app.js',
  './js/stations/digital.js',
  './js/stations/extrude.js',
  './js/stations/fault.js',
  './js/stations/hall.js',
  './js/stations/jet.js',
  './js/stations/lab.js',
  './js/stations/motion.js',
  './js/stations/post.js',
  './js/stations/powder.js',
  './js/stations/printer.js',
  './js/stations/props.js',
  './js/stations/resin.js',
  './js/stations/safety.js',
  './js/world.js',
  './vendor/gsap.min.js',
  './vendor/rapier.min.js',
  './vendor/three/OrbitControls.js',
  './vendor/three/RoomEnvironment.js',
  './vendor/three/three.module.min.js',
  './vendor/Tone.js',
];
const NAME = 'p3d-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // 只清掉本站自己的舊快取；同網域的其他專案不動
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('p3d-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), hit = await c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true });
    if (hit) return hit;
    return fetch(q);
  })());
});
