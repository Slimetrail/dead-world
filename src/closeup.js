(function () {
  'use strict';
  var MAN = self.DW_CLOSEUPS || { rooms: {} }, BASE = 'look3d/closeups/';
  var off = /[?&]closeup=0/.test(location.search);
  var cv = null, cx = null, back = null, cur = null, want = null, raf = 0, shownAt = 0, lru = [], cache = {}, stats = { opens: 0, readyMs: [], drawn: 0, errors: [] };
  function el() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'closeup';
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:3;display:none;opacity:0;transition:opacity 180ms linear;image-rendering:crisp-edges;image-rendering:pixelated;background:#000;touch-action:none';
    back = document.createElement('button'); back.id = 'closeupBack'; back.setAttribute('aria-label', 'Close'); back.textContent = 'Close';
    back.style.cssText = 'position:fixed;left:calc(8px + env(safe-area-inset-left, 0px));bottom:calc(8px + env(safe-area-inset-bottom, 0px));min-width:72px;height:48px;z-index:9;display:none;font:700 17px/46px system-ui,sans-serif;padding:0 12px;color:#eee;background:rgba(20,22,26,.85);border:1px solid #6c7783;border-radius:6px;padding:0';
    document.body.appendChild(cv); document.body.appendChild(back);
    back.onclick = function () { if (window.DWApp && DWApp.closeFromCloseup) DWApp.closeFromCloseup(); else api.close(); };

  }
  function screenPx() {
    var d = window.devicePixelRatio || 1, r = cv ? cv.getBoundingClientRect() : null, w = r && r.width ? r.width : window.innerWidth, h = r && r.height ? r.height : window.innerHeight;
    return { w: Math.round(w * d), h: Math.round(h * d), dpr: d };
  }
  function pickScale(room) {
    var S = screenPx(), best = null, big = null;
    Object.keys(room.scales).forEach(function (k) { var s = room.scales[k]; if (!big || s.w * s.h > big.w * big.h) big = s; if (s.w >= S.w - 1 && s.h >= S.h - 1 && (!best || s.w * s.h < best.w * best.h)) best = s; });
    return best || big;
  }
  function maxRooms() { return (window.devicePixelRatio || 1) >= 3 ? 1 : 2; }
  function bitmap(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); });
  }
  function load(type, state) {
    var room = MAN.rooms[type]; if (!room || off) return null;
    if (room.states) { state = room.states[state] ? state : Object.keys(room.states)[0]; room = room.states[state]; }
    var key = type + '|' + (state || ''); if (cache[key]) { touch(key); return cache[key]; }
    var s = pickScale(room), t0 = performance.now(), e = { type: type, state: state || null, room: room, s: s, still: null, sheets: [], ready: false, loopReady: false, t0: t0 };
    e.p = bitmap(BASE + s.still).then(function (b) { e.still = b; e.ready = true; stats.readyMs.push(Math.round(performance.now() - t0)); if (cur === e) paint(true);
      return Promise.all((s.loops || []).map(function (L) { return bitmap(BASE + L.sheet); })).then(function (bs) { e.sheets = bs; e.loopReady = bs.length > 0; });
    }).catch(function (err) { stats.errors.push(String(err && err.message || err)); if (cur === e && !e.ready) api.close(); });
    cache[key] = e; touch(key); return e;
  }
  function touch(type) {
    lru = lru.filter(function (k) { return k !== type; }); lru.unshift(type);
    while (lru.length > maxRooms()) { var k = lru.pop(), o = cache[k]; if (o && o !== cur) { if (o.still) o.still.close(); o.sheets.forEach(function (b) { b.close(); }); } delete cache[k]; }
  }
  function size() { var S = screenPx(), w = S.w, h = S.h;
 var ch = cv.width !== w || cv.height !== h; if (ch) { cv.width = w; cv.height = h; } cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; return ch; }

  function origin(e) {
    var W = cv.width, H = cv.height, s = e.s, k = (s.w >= W - 1 && s.h >= H - 1) ? 1 : Math.max(W / s.w, H / s.h);
    return { x: Math.round((W - s.w * k) / 2), y: Math.round((H - s.h * k) / 2), k: k };
  }
  function U(o, v, ax) { return (ax ? o.y : o.x) + (o.k === 1 ? v : Math.round(v * o.k)); }
  function paint(full) {
    var e = cur; if (!e || !e.ready || !cv) return;
    if (size()) full = true; var o = origin(e);
    if (full) { cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height); if (o.k === 1) cx.drawImage(e.still, o.x, o.y); else cx.drawImage(e.still, o.x, o.y, Math.ceil(e.s.w * o.k), Math.ceil(e.s.h * o.k)); }
    if (e.loopReady) {
      var n = e.room.frames, f = (api.hold != null ? api.hold : Math.floor((performance.now() - shownAt) / 1000 * e.room.fps)) % n;
      e.s.loops.forEach(function (L, i) { var c = L.cols, p = L.pad || 0, cw = L.w + p + p, chh = L.h + p + p; cx.drawImage(e.sheets[i], (f % c) * cw + p, Math.floor(f / c) * chh + p, L.w, L.h, U(o, L.x, 0), U(o, L.y, 1), U(o, L.x + L.w, 0) - U(o, L.x, 0), U(o, L.y + L.h, 1) - U(o, L.y, 1)); });     stats.drawn++;
    }
    if (full || !api.covering) { cv.style.opacity = '1'; api.covering = true; }
  }
  function loop() { raf = 0; if (!cur) return; paint(false); raf = requestAnimationFrame(loop); }
  function vvChange() { if (cur && cv && cv.style.display !== 'none') paint(true); }
  window.addEventListener('resize', vvChange); if (window.visualViewport) window.visualViewport.addEventListener('resize', vvChange);
  var api = {
    covering: false, stats: stats, hold: null,
    get loopReady() { return !!(cur && cur.loopReady); }, get ready() { return !!(cur && cur.ready); }, get scale() { return cur ? cur.s.w + 'x' + cur.s.h : null; }, get current() { return cur ? cur.type : null; }, get state() { return cur ? cur.state : null; }, has: function (type) { return !off && !!MAN.rooms[type]; },
    prefetch: function (type, state) { el(); want = type; return !!load(type, state); },
    open: function (type, state) {
      var e = load(type, state); if (!e) return false; el(); cur = e; stats.opens++; shownAt = performance.now();
      cv.style.display = 'block'; back.style.display = 'block'; var tb = document.getElementById('top'); if (tb) document.documentElement.style.setProperty('--cu-top', Math.ceil(tb.getBoundingClientRect().bottom + 4) + 'px'); document.body.classList.add('cu-open'); if (e.ready) paint(true);
      if (!raf) raf = requestAnimationFrame(loop); return true;
    },
    close: function () {
      if (!cv) return; var was = cur; cur = null; want = null; api.covering = false; if (raf) cancelAnimationFrame(raf); raf = 0; document.body.classList.remove('cu-open');
      if (was && maxRooms() === 1) Object.keys(cache).forEach(function (k) { if (cache[k] === was) { if (was.still) was.still.close(); was.sheets.forEach(function (b) { b.close(); }); delete cache[k]; lru = lru.filter(function (x) { return x !== k; }); } });
      cv.style.opacity = '0'; cv.style.display = 'none'; back.style.display = 'none';
    },
    coverInfo: function () {
      var e = cur; if (!e || !cv) return null; var o = origin(e), aw = o.k === 1 ? e.s.w : Math.ceil(e.s.w * o.k), ah = o.k === 1 ? e.s.h : Math.ceil(e.s.h * o.k), m = { left: Math.max(0, o.x), top: Math.max(0, o.y), right: Math.max(0, cv.width - (o.x + aw)), bottom: Math.max(0, cv.height - (o.y + ah)) };
      return { canvas: [cv.width, cv.height], art: [e.s.w, e.s.h], scaleUp: o.k, drawn: [aw, ah], bleed: e.s.bleed || 0, origin: [o.x, o.y], margins: m, covers: !m.left && !m.top && !m.right && !m.bottom, rooms: Object.keys(cache).length };
    },
    textureBytes: function () { var b = 0; Object.keys(cache).forEach(function (k) { var e = cache[k]; if (e.still) b += e.still.width * e.still.height * 4; e.sheets.forEach(function (s) { b += s.width * s.height * 4; }); }); return b; },
    files: function () { var a = []; Object.keys(MAN.rooms).forEach(function (t) { (MAN.rooms[t].states ? Object.keys(MAN.rooms[t].states).map(function (k) { return MAN.rooms[t].states[k]; }) : [MAN.rooms[t]]).forEach(function (r) { Object.keys(r.scales).forEach(function (k) { a.push(BASE + r.scales[k].still); (r.scales[k].loops || []).forEach(function (L) { a.push(BASE + L.sheet); }); }); }); }); return a; }
  };
  window.DWCloseup = api;

  if ('serviceWorker' in navigator && !off) navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: 'PRECACHE_CLOSEUPS', screen: screenPx()   }); }).catch(function () {});
})();

