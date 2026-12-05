/* 지문분석 도우미 서비스 워커 — 화면·코드를 이 컴퓨터에 받아 두고(인터넷 없이도 열림), 새 버전이 나오면 알려 줘요.
 * 이 파일은 build.js 가 아래 VER 값을 채워 sw.js 로 만들어요. 파일 내용이 바뀌면 버전이 바뀌어 '새 버전이 있어요'가 떠요. */
var VER = '773b8d153d', CACHE = 'psg-' + VER, FILES = ['./', 'index.html', 'engine.js', 'code.gs', 'lib.gs', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('psg-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return; var u = new URL(r.url); if (u.origin !== location.origin) return;   /* 공용 자료실(구글) 요청은 그대로 인터넷으로 */
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (m) { return m || fetch(r); }));
});
