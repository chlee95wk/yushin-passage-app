/* 지문분석 도우미 · 브라우저 안의 '작은 서버' (시험판)
 * 서버(server_src.js)가 하던 일 — 구글 시트 흉내·캐시 흉내·Code.gs 실행 — 을 브라우저 안에서 한다.
 * 자료는 이 브라우저의 IndexedDB 에 저장된다. 화면(Index.html)은 google.script.run.api(...) 로 부르고,
 * 그 부름을 인터넷 대신 여기로 보낸다. */
(function () {
  'use strict';
  var sheets = {}, cacheMap = new Map(), dirty = false, DBN = 'yushin-passage', STORE = 'kv';

  /* ---------- 구글 시트 흉내 (server_src.js 와 같은 모양) ---------- */
  function wrap(s) {
    return {
      getLastRow: function () { return s.data.length; },
      getMaxRow: function () { return 1000; }, getMaxRows: function () { return 1000; },
      getDataRange: function () { return { getValues: function () { return s.data.map(function (r) { return r.slice(); }); } }; },
      getRange: function (r, c, nr, nc) {
        return {
          setValues: function (v) {
            if (s.text) v = v.map(function (rw) { return rw.map(function (x) { return (x === '' || x === null || x === undefined) ? '' : String(x); }); });
            for (var i = 0; i < v.length; i++) { s.data[r - 1 + i] = s.data[r - 1 + i] || []; for (var j = 0; j < v[i].length; j++) s.data[r - 1 + i][c - 1 + j] = v[i][j]; }
            dirty = true;
          },
          getValues: function () { var o = []; for (var i = 0; i < nr; i++) { var row = (s.data[r - 1 + i] || []).slice(c - 1, c - 1 + nc); while (row.length < nc) row.push(''); o.push(row); } return o; },
          setNumberFormat: function (f) { if (f === '@') s.text = true; }
        };
      },
      appendRow: function (row) { s.data.push(s.text ? row.map(function (x) { return (x === '' || x === null || x === undefined) ? '' : String(x); }) : row.slice()); dirty = true; },
      deleteRow: function (r) { s.data.splice(r - 1, 1); dirty = true; },
      deleteRows: function (r, n) { s.data.splice(r - 1, n); dirty = true; }
    };
  }
  var ss = {
    getSheetByName: function (n) { return sheets[n] ? wrap(sheets[n]) : null; },
    insertSheet: function (n) { sheets[n] = { name: n, data: [] }; dirty = true; return wrap(sheets[n]); },
    getSheets: function () { return Object.keys(sheets).map(function (k) { return wrap(sheets[k]); }); },
    deleteSheet: function () {}
  };
  var CacheService = { getScriptCache: function () { return {
    get: function (k) { var x = cacheMap.get(k); if (x && x.exp > Date.now()) return x.v; if (x) cacheMap.delete(k); return null; },
    put: function (k, v, sec) { cacheMap.set(k, { v: String(v), exp: Date.now() + (sec || 600) * 1000 }); dirty = true; },
    remove: function (k) { cacheMap.delete(k); dirty = true; },
    getAll: function (ks) { var o = {}; ks.forEach(function (k) { var x = cacheMap.get(k); if (x && x.exp > Date.now()) o[k] = x.v; }); return o; },
    putAll: function (o, sec) { Object.keys(o).forEach(function (k) { cacheMap.set(k, { v: String(o[k]), exp: Date.now() + (sec || 600) * 1000 }); }); dirty = true; },
    removeAll: function (ks) { ks.forEach(function (k) { cacheMap.delete(k); }); dirty = true; }
  }; } };

  /* ---------- SHA-256 (동기식: Code.gs 가 그 자리에서 결과를 기다려서 필요) ---------- */
  var K = [], H0 = [];
  (function () { var p = 2, n = 0; while (n < 64) { var ok = true; for (var d = 2; d * d <= p; d++) if (p % d === 0) { ok = false; break; } if (ok) { if (n < 8) H0[n] = Math.floor((Math.pow(p, 0.5) % 1) * 4294967296); K[n] = Math.floor((Math.cbrt(p) % 1) * 4294967296); n++; } p++; } })();
  function sha256(bytes) {
    var l = bytes.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb); m.set(bytes); m[l] = 0x80;
    var dv = new DataView(m.buffer); dv.setUint32(nb - 8, Math.floor(l / 536870912)); dv.setUint32(nb - 4, (l << 3) >>> 0);
    var h = H0.slice(), w = new Array(64);
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var o = 0; o < nb; o += 64) {
      for (var i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (i = 16; i < 64; i++) { var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[i] + w[i]) | 0, S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    var out = []; for (i = 0; i < 8; i++) for (var k = 3; k >= 0; k--) { var v = (h[i] >>> (k * 8)) & 255; out.push(v > 127 ? v - 256 : v); }
    return out;   /* 앱스크립트처럼 부호 있는 바이트 배열 */
  }
  var Utilities = { computeDigest: function (alg, str) { return sha256(new TextEncoder().encode(String(str))); }, DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' } };
  var LockService = { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } };

  /* ---------- 저장소: IndexedDB ---------- */
  function idb() { return new Promise(function (ok, no) { var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function () { r.result.createObjectStore(STORE); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
  function idbGet(k) { return idb().then(function (d) { return new Promise(function (ok, no) { var q = d.transaction(STORE).objectStore(STORE).get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; }); }); }
  function idbPut(k, v) { return idb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = ok; t.onerror = function () { no(t.error); }; }); }); }
  function snapshot() { var n = Date.now(), c = {}; cacheMap.forEach(function (x, k) { if (x.exp > n) c[k] = x; }); return { v: 1, savedAt: n, sheets: sheets, cache: c }; }
  var saving = false;
  function flush() { if (!dirty || saving) return Promise.resolve(); dirty = false; saving = true; return idbPut('db', JSON.parse(JSON.stringify(snapshot()))).then(function () { saving = false; if (dirty) flush(); }, function (e) { saving = false; dirty = true; console.warn('저장 실패', e); }); }
  setInterval(flush, 800);
  window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

  /* ---------- Code.gs 불러와서 실행 ---------- */
  var E = window.PSG_ENGINE = { api: null, run: null, flush: flush, snapshot: snapshot, ver: window.PSG_VER || 'dev', pw: 'psg-local-app', kvGet: idbGet, kvPut: idbPut };
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   /* 브라우저가 공간이 모자랄 때 자료를 멋대로 지우지 않게 부탁해요 */
  function txt(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); }); }
  E.ready = Promise.all([idbGet('db'), txt('lib.gs'), txt('code.gs')]).then(function (a) {
    var j = a[0];
    if (j && j.sheets) { Object.keys(j.sheets).forEach(function (k) { sheets[k] = { name: k, data: j.sheets[k].data, text: !!j.sheets[k].text }; }); var n = Date.now(); Object.keys(j.cache || {}).forEach(function (k) { if (j.cache[k].exp > n) cacheMap.set(k, j.cache[k]); }); }
    var body = a[1] + '\n' + a[2] + '\n;return { api: api, run: function (s) { return eval(s); } };';
    var mod = new Function('__NODE__', '__VER__', 'SpreadsheetApp', 'LockService', 'CacheService', 'Utilities', 'HtmlService', 'ContentService', 'Logger', body)(
      true, E.ver, { getActiveSpreadsheet: function () { return ss; } }, LockService, CacheService, Utilities, {}, {}, { log: function () { console.log.apply(console, arguments); } });
    E.api = mod.api; E.run = mod.run;
    try { E.run('setup()'); } catch (e) { console.warn('setup 경고', e.message); }
    try { E.run('setSetting("teacherPw", ' + JSON.stringify(E.pw) + ')'); } catch (e) { console.warn('내부 설정 경고', e.message); }   /* 이 앱은 내 컴퓨터 안에서만 돌아서 내부 열쇠 하나로 충분해요 */
    return flush();
  });

  /* ---------- 화면이 부르는 google.script.run ---------- */
  function mk(ok, bad) {
    return {
      withSuccessHandler: function (f) { return mk(f, bad); }, withFailureHandler: function (f) { return mk(ok, f); },
      api: function (a, p) {
        E.ready.then(function () {
          var r; try { r = E.api(a, p); r = r === undefined ? r : JSON.parse(JSON.stringify(r)); } catch (e) { if (bad) bad(e); return; }
          if (dirty) flush();   /* 바뀐 것은 바로 저장소에 내려요(창을 닫아도 잃지 않게) */
          setTimeout(function () { if (ok) ok(r); }, 0);
        }, function (e) { if (bad) bad(e); });
      }
    };
  }
  window.google = { script: { run: mk(null, null) } }; window.__SRV = true;

  /* ---------- 설치 · 자동 업데이트 알림 (서비스 워커) ---------- */
  function updBar(reg) {
    if (document.getElementById('psgUpd')) return;
    var b = document.createElement('div'); b.id = 'psgUpd'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;background:#14163B;color:#fff;border-radius:14px;padding:12px 16px;display:flex;gap:12px;align-items:center;font:15px/1.3 "Malgun Gothic",sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3)';
    var t = document.createElement('span'); t.textContent = '새 버전이 있어요. 지금 바꿀까요?';
    var go = document.createElement('button'); go.id = 'psgUpdGo'; go.textContent = '바꾸기'; go.style.cssText = 'background:#2D5AFE;color:#fff;border:0;border-radius:10px;padding:8px 16px;font-weight:800;cursor:pointer';
    var no = document.createElement('button'); no.id = 'psgUpdNo'; no.textContent = '나중에'; no.style.cssText = 'background:transparent;color:#cfd6ff;border:1px solid #4a507f;border-radius:10px;padding:8px 14px;cursor:pointer';
    go.onclick = function () { E.flush().then(function () { if (reg.waiting) reg.waiting.postMessage('skip'); else location.reload(); }); }; no.onclick = function () { b.remove(); };
    b.appendChild(t); b.appendChild(go); b.appendChild(no); document.body.appendChild(b);
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        E.sw = reg; var had = !!navigator.serviceWorker.controller;
        function watch(w) { w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) updBar(reg); }); }
        if (reg.waiting && had) updBar(reg);
        reg.addEventListener('updatefound', function () { if (reg.installing) watch(reg.installing); });
        reg.update().catch(function () {}); setInterval(function () { reg.update().catch(function () {}); }, 30 * 60 * 1000);
      }).catch(function (e) { console.warn('서비스 워커 등록 실패', e); });
      var reloaded = false, hadSW = !!navigator.serviceWorker.controller;   /* 처음 설치 때는 다시 열지 않고, 새 버전으로 바꿀 때만 다시 열어요 */
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloaded || !hadSW) return; reloaded = true; location.reload(); });
    });
  }
})();
