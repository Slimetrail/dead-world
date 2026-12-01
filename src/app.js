(function () {
  'use strict';
  var S = window.DWSim, C = window.DWChunks, T = window.DWTicker, G = C.GEOM, GZ = window.DWGestures, L = window.DWLines;

  var LK = window.DWLook, LZ = LK.ZOOMS, ZOOMS = LZ.map(function (z) { return z.s; }), zoomI = 1;
  function zf() { return ZOOMS[zoomI]; }
  function S2(v) { return Math.round(v * zf()); }
  var PUBLIC = document.documentElement.getAttribute('data-public') === '1';
  var qs = new URLSearchParams(PUBLIC ? '' : location.search);
  var CLEAN = !!qs.get('clean');
  var R2POS = !!qs.get('r2pos');

  var HALFPX = +(qs.get('halfpx') || 0);
  var STRETCH = !!qs.get('stretch');
  var settings = {};
  qs.forEach(function (v, k) { if (k.indexOf('set.') === 0) { var n = k.slice(4); settings[n] = v === 'true' ? true : v === 'false' ? false : +v; } });
  var base, ticker;
  function setBase(b) { base = b; if (typeof caches !== 'undefined' && caches) caches.forEach(function (c) { c.clear(); }); ticker = new T.Ticker({ seed: b.seed, showPlaceholders: false  , cfg: T.Ticker.cfgFromSettings(b.settings) }); ticker.consume(base); shownMsg = null; }
  function baseMs() { return base.tick * base.settings.tickRealMs; }
  var shownMsg = null;
  var cache = null, caches = null;
  setBase(new S.Base({ seed: +(qs.get('seed') || 1), settings: settings }));
  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var cam = { x: -2 * G.cellPx, y: 0 }, mode = null, view = { w: 0, h: 0, cssW: 0, cssH: 0, dpr: 1, topDev: 0, observed: null };
  var elTop = document.getElementById('top'), elMenu = document.getElementById('menu'), elBottom = document.getElementById('bottomBar');
  function chunkOptsZ(zi) { var z = LZ[zi]; return { chunkW: z.chunkW, chunkFloors: z.chunkFloors, marginX: z.marginX, marginY: z.marginY }; }
  function chunkOpts() { return chunkOptsZ(zoomI); }

  function resize() {
    var realDpr = window.devicePixelRatio || 1;
    var dpr = qs.get('r1backing') ? 1 : realDpr;
    sizeTicker();
    var topCss = elTop.getBoundingClientRect().height;
    var topDev, bw, bh;
    if (R2POS) {
      topCss = 94; topDev = topCss * dpr; bw = Math.round(window.innerWidth * dpr); bh = Math.round(Math.max(1, window.innerHeight - topCss) * dpr);
      canvas.style.top = topCss + 'px';
    } else {
      topDev = Math.ceil(topCss * dpr - 1e-6);
      bw = Math.floor(window.innerWidth * dpr + 1e-6);
      var botCss = elBottom && getComputedStyle(elBottom).display !== 'none' ? elBottom.getBoundingClientRect().height : 0;
      var botDev = Math.ceil(botCss * dpr - 1e-6);
      bh = Math.max(1, Math.floor(window.innerHeight * dpr + 1e-6) - topDev - botDev);
      canvas.style.top = ((HALFPX === 1 ? topDev + 0.5 : topDev) / dpr) + 'px';
      if (HALFPX === 2) { canvas.style.willChange = 'transform'; canvas.style.transform = 'translateY(' + (0.5 / dpr) + 'px)'; }
    }
    canvas.style.left = '0px';
    canvas.width = bw; canvas.height = bh;
    canvas.style.width = (bw / dpr) + 'px'; canvas.style.height = (bh / dpr) + 'px';
    if (STRETCH) { canvas.style.width = (bw / dpr * 1.03) + 'px'; canvas.style.height = (bh / dpr * 1.03) + 'px'; }
    elMenu.style.top = (topDev / dpr) + 'px';
    view.w = bw; view.h = bh; view.cssW = bw / dpr; view.cssH = bh / dpr; view.dpr = dpr; view.topDev = topDev;
    ctx.imageSmoothingEnabled = false;
  }

  if (window.ResizeObserver && !R2POS && !HALFPX && !STRETCH && !qs.get('r1backing')) {
    try {
      new ResizeObserver(function (entries) {
        var e = entries[0], d = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
        if (!d) return;
        view.observed = { w: d.inlineSize, h: d.blockSize };
        if (d.inlineSize !== canvas.width || d.blockSize !== canvas.height) { canvas.width = d.inlineSize; canvas.height = d.blockSize; view.w = d.inlineSize; view.h = d.blockSize; view.backingCorrected = (view.backingCorrected || 0) + 1; ctx.imageSmoothingEnabled = false; draw(); }
      }).observe(canvas, { box: 'device-pixel-content-box' });
    } catch (err) { view.observerError = String(err); }
  }
  window.addEventListener('resize', resize);

  function roomById(id) { for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].id === id) return base.rooms[i]; return null; }

  caches = [0, 1, 2].map(function (zi) { return new LK.ZCache(zi, function () { return base; }); });
  LK.setAsync(!qs.get('selftest'));
  var PAINT_BUDGET_MS = 6, prevZi = null, lastCam = { x: cam.x, y: cam.y }, lastUnready = 0, unreadyRun = 0, maxUnreadyRun = 0;
  cache = caches[1]; var ovCache = caches[0], closeCache = caches[2], memPeak = 0, memPeakZ = [0, 0, 0], lastPeople = null;
  function textureBytesZ(zi) { return caches[zi].textureBytes() + LK.spriteBytes[zi]; }
  function textureBytesAll() { return caches[0].textureBytes() + caches[1].textureBytes() + caches[2].textureBytes() + LK.spriteBytesAll(); }

  function worldToScreen(f, x) { var z = zf(); return [Math.round((x * G.cellPx - cam.x) * z), Math.round((G.skyPx + f * G.floorPx - cam.y) * z)]; }
  function onScreen(sx, sy) { var z = zf(); return sx > -G.cellPx * z && sx < view.w && sy > -G.floorPx * z && sy < view.h; }

  var sticker = null, STICKER_AT = { x: 64, y: 64 };
  if (window.DWTestSticker) { var im = new Image(); im.onload = function () { sticker = im; }; im.src = window.DWTestSticker.dataUrl; }
  var showSticker = (!!qs.get('sticker') || !!qs.get('selftest')) && !CLEAN;

  function drawPlaceholder(k, o, z) {
    var p = k.split(':'), xy = worldToScreen(+p[0] * o.chunkFloors, +p[1] * o.chunkW), w = Math.round(o.chunkW * G.cellPx * z), h = Math.round(o.chunkFloors * G.floorPx * z);
    ctx.fillStyle = '#0d0f13'; ctx.fillRect(xy[0], xy[1], w, h);
    if (prevZi == null) return;
    var pc = caches[prevZi], po = chunkOptsZ(prevZi), wx0 = +p[1] * o.chunkW * G.cellPx, wy0 = G.skyPx + +p[0] * o.chunkFloors * G.floorPx, ww = o.chunkW * G.cellPx, wh = o.chunkFloors * G.floorPx;
    ctx.save(); ctx.beginPath(); ctx.rect(xy[0], xy[1], w, h); ctx.clip(); ctx.imageSmoothingEnabled = false;
    pc.loaded.forEach(function (pic, pk) {
      var q = pk.split(':'), px0 = +q[1] * po.chunkW * G.cellPx, py0 = G.skyPx + +q[0] * po.chunkFloors * G.floorPx, pw = po.chunkW * G.cellPx, ph = po.chunkFloors * G.floorPx;
      if (px0 >= wx0 + ww || px0 + pw <= wx0 || py0 >= wy0 + wh || py0 + ph <= wy0) return;
      ctx.drawImage(pic.canvas, Math.round((px0 - cam.x) * z), Math.round((py0 - cam.y) * z), Math.round(pw * z), Math.round(ph * z));
    });
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }

  var lastPhases = null;
  function ringAhead(onScreenKeys, dx, dy, vw, vh) {
    if (!dx && !dy) return [];
    if (Math.abs(dx) > vw || Math.abs(dy) > vh) return [];
    var r0 = Infinity, r1 = -Infinity, c0 = Infinity, c1 = -Infinity, out = [];
    onScreenKeys.forEach(function (k) { var p = k.split(':'); r0 = Math.min(r0, +p[0]); r1 = Math.max(r1, +p[0]); c0 = Math.min(c0, +p[1]); c1 = Math.max(c1, +p[1]); });
    if (Math.abs(dx) >= Math.abs(dy)) { var c = dx > 0 ? c1 + 1 : c0 - 1; for (var r = r0; r <= r1; r++) out.push(r + ':' + c); }
    else { var rr = dy > 0 ? r1 + 1 : r0 - 1; if (rr >= 0) for (var cc2 = c0; cc2 <= c1; cc2++) out.push(rr + ':' + cc2); }
    return out;
  }
  function draw() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = LK.skyColor; ctx.fillRect(0, 0, view.w, view.h);
    var zi = zoomI, o = chunkOpts(), z = zf(), cc = caches[zi], vc;
    caches.forEach(function (c, i) { if (i !== zi && i !== prevZi) c.clear(); }); LK.freeSprites(zi);
    var tp0 = performance.now(); vc = C.visibleChunks(cam, { w: Math.ceil(view.w / z), h: Math.ceil(view.h / z) }, o, G);
    var onSet = new Set(vc.onScreen), ring = ringAhead(vc.onScreen, cam.x - lastCam.x, cam.y - lastCam.y, view.w / z, view.h / z); lastCam.x = cam.x; lastCam.y = cam.y;
    cc.sync(vc.onScreen.concat(vc.wanted.filter(function (k) { return !onSet.has(k); }), ring.filter(function (k) { return !onSet.has(k); })), onSet);
    var tp1 = performance.now(); cc.paint(PAINT_BUDGET_MS);
    var tp2 = performance.now(), unready = 0;
    vc.onScreen.forEach(function (k) {
      var p = k.split(':'), pic = cc.loaded.get(k), xy = worldToScreen(+p[0] * o.chunkFloors, +p[1] * o.chunkW);
      if (pic) ctx.drawImage(pic.canvas, xy[0], xy[1]);
      else { unready++; drawPlaceholder(k, o, z); }
    });
    lastUnready = unready; unreadyRun = unready ? unreadyRun + 1 : 0; maxUnreadyRun = Math.max(maxUnreadyRun, unreadyRun);
    if (!unready && prevZi != null) { caches[prevZi].clear(); prevZi = null; }
    base.jobs.forEach(function (j) {
      var xy = worldToScreen(j.f, j.x); if (!onScreen(xy[0], xy[1])) return;
      ctx.fillStyle = '#16120b'; ctx.fillRect(xy[0] + S2(8), xy[1] + S2(G.floorPx - 52), S2(j.w * G.cellPx - 16), Math.max(2, S2(8)));
      ctx.fillStyle = LK.PAL.amber; ctx.fillRect(xy[0] + S2(8), xy[1] + S2(G.floorPx - 52), S2(Math.floor((j.w * G.cellPx - 16) * j.done / j.need)), Math.max(2, S2(8)));
    });
    var tp3 = performance.now(); lastPeople = LK.drawPeople(ctx, base, zi, function (wx, wy) { return [Math.round((wx - cam.x) * z), Math.round((wy - cam.y) * z)]; }, view, baseMs());
    var tp4 = performance.now(); drawHighlight();
    memPeak = Math.max(memPeak, textureBytesAll()); memPeakZ[zi] = Math.max(memPeakZ[zi], textureBytesZ(zi));
    if (showSticker && sticker) ctx.drawImage(sticker, STICKER_AT.x, STICKER_AT.y);
    if (!PUBLIC && !CLEAN) drawCanvasLabel();
    hud(vc);
    lastPhases = { sync: tp1 - tp0, paint: tp2 - tp1, blit: tp3 - tp2, people: tp4 - tp3, rest: performance.now() - tp4 };
  }

  function selValid(sel) { return sel.mode === 'dig' ? base.canDig(sel.f, sel.x) : sel.mode === 'room' ? base.canPlaceRoom(sel.f, sel.x, 2) : base.cell(sel.f, sel.x).t === 'open'; }
  function drawHighlight() {
    var sel = confirmer.sel; if (!sel) return;
    var xy = worldToScreen(sel.f, sel.x), w = sel.mode === 'room' ? 2 : 1, lw = Math.max(2, S2(8));
    ctx.strokeStyle = selValid(sel) ? '#ffd84a' : '#ff5050'; ctx.lineWidth = lw;
    ctx.strokeRect(xy[0] + lw / 2, xy[1] + lw / 2, S2(w * G.cellPx) - lw, S2(G.floorPx) - lw);
  }

  var CANVAS_LABEL = 'look-r8 test build, box only, not the stack pick, code-drawn art';
  function canvasLabelLines() {
    ctx.font = Math.round(12 * view.dpr) + 'px monospace';
    var max = view.w - Math.round(16 * view.dpr), words = CANVAS_LABEL.split(' '), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > max) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return { lines: lines, max: max, widths: lines.map(function (l) { return ctx.measureText(l).width; }) };
  }
  function drawCanvasLabel() {
    var L = canvasLabelLines(), lh = Math.round(16 * view.dpr), x = Math.round(8 * view.dpr);
    ctx.fillStyle = '#fff';
    L.lines.forEach(function (ln, i) { ctx.fillText(ln, x, view.h - Math.round(6 * view.dpr) - (L.lines.length - 1 - i) * lh); });
  }
  var elClock = document.getElementById('clock'), elStatus = document.getElementById('status');
  function hud(vc) {
    elClock.textContent = base.clockText() + (base.menuOpen ? '  [PAUSED: menu]' : clockHeld() ? '  [PAUSED]' : '');
    var w = base.wave || base.lastWave;
    elStatus.textContent = 'lowest ' + T.levelName(base.lowestLevel()) + ' | jobs ' + base.jobs.length +
      ' | wave ' + (base.wave ? ('LIVE z=' + base.zombies.filter(function (z) { return z.alive; }).length) : (w ? 'ended: ' + w.endReason : 'none')) +
      ' | chunks ' + caches[zoomI].loaded.size + ' (' + (textureBytesAll() / 1048576).toFixed(1) + ' MB) | DPR ' + view.dpr;
  }

  var elTicker = document.getElementById('ticker'), elLine = document.getElementById('tickerLine'), elMeasure = document.getElementById('tickerMeasure');
  var TICKER_PX = 13, TICKER_MIN_PX = 12, TICKER_LINE_PX = 18;
  function longestCandidates() {
    var c = [];
    T.LINES.ids.forEach(function (id) { T.LINES.lines[id].forEach(function (l) { c.push(T.fill(l.text, { level: T.levelName(999) })); }); });
    Object.keys(T.PLACEHOLDER_IDS).forEach(function (k) { var ph = T.PLACEHOLDER_IDS[k]; c.push('PLACEHOLDER (' + ph[0] + ' ' + ph[1] + ', x999): no approved line yet'); });
    c.push('PLACEHOLDER (TK-33 New floor reached, Level 999, x999): no approved line yet'); c.push('STATUS: wave in progress');
    return c;
  }
  function sizeTicker() {
    var px = Math.max(TICKER_MIN_PX, TICKER_PX);
    elLine.style.fontSize = px + 'px'; elMeasure.style.fontSize = px + 'px';
    elMeasure.style.width = elLine.clientWidth + 'px';
    var h = TICKER_LINE_PX;
    longestCandidates().forEach(function (t) { elMeasure.textContent = t; h = Math.max(h, elMeasure.scrollHeight); });
    elTicker.style.height = (h + 8 + 1) + 'px';
    elLine.style.setProperty('--roll', (h + 8) + 'px');
  }
  function showLine(msg) {
    shownMsg = msg;
    elLine.textContent = msg ? msg.text : ''; elLine.dataset.id = msg ? msg.id : ''; elLine.dataset.placeholder = msg && msg.placeholder ? '1' : '0';
    elLine.classList.toggle('ph', !!(msg && msg.placeholder)); elLine.classList.toggle('status', !!(msg && msg.status));
    elLine.classList.remove('roll'); void elLine.offsetWidth; elLine.classList.add('roll');
  }
  function tickerFrame() {
    ticker.consume(base);
    ticker.advance(baseMs());

    if (ticker.current !== shownMsg) showLine(ticker.current);
  }
  function lineFits() {
    var r = elLine.getBoundingClientRect(), s = elTicker.getBoundingClientRect(), fs = parseFloat(getComputedStyle(elLine).fontSize);

    return { fits: elLine.scrollWidth <= elLine.clientWidth && elLine.scrollHeight <= elTicker.clientHeight - 8 && r.left >= 0 && r.right <= window.innerWidth + 0.5 && r.bottom <= s.bottom - 5 + 0.5 && fs >= TICKER_MIN_PX,
      scrollW: elLine.scrollWidth, clientW: elLine.clientWidth, scrollH: elLine.scrollHeight, stripH: elTicker.clientHeight, stripW: Math.round(s.width), fontPx: fs,
      rows: Math.round(elLine.scrollHeight / TICKER_LINE_PX) };
  }

  var menu = document.getElementById('menu');
  function setMenu(open) { if (open) base.openMenu(); else base.closeMenu(); menu.classList.toggle('open', open); }
  document.getElementById('bMenu').onclick = function () { setMenu(!base.menuOpen); };
  document.getElementById('bClose').onclick = function () { setMenu(false); };
  var tbl = document.getElementById('settings');
  Object.keys(S.SETTING_INFO).forEach(function (k) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + k + '</td><td>' + base.settings[k] + '</td><td>' + S.SETTING_INFO[k][1] + '</td>'; tbl.appendChild(tr); });
  document.getElementById('bWave').onclick = function () { if (!base.wave && !base.menuOpen) doAct({ k: 'wave' }); };

  var ROOM_TYPES = S.STARTING_ROOMS.map(function (r) { return r[0]; }).concat(['new room']);
  var acts = [], gameActive = false, lastSaveTick = 0, listeners = {};
  function emit(n, d) { (listeners[n] || []).forEach(function (fn) { try { fn(d); } catch (e) { setTimeout(function () { throw e; }); } }); }
  function applyAct(b, a) {
    if (a.k === 'dig') return b.dig(a.f, a.x);
    if (a.k === 'room') return b.placeRoom(ROOM_TYPES.indexOf(a.type) >= 0 ? a.type : 'new room', a.f, a.x, 2);
    if (a.k === 'stairs') return b.placeStairs(a.f, a.x);
    if (a.k === 'wave') return b.wave ? null : b.startWave({ zombies: 10 });
    if (a.k === 'staff') { var r = null; b.rooms.forEach(function (x) { if (x.id === a.room) r = x; }); if (!r) return null; try { b.staffRoom(r, a.n, false); return r; } catch (e) { return null; } }
    return null;
  }
  function doAct(a) {
    var res = applyAct(base, a);
    if (res) { a.t = base.tick; acts.push(a); saveGame(); emit(a.k, a); }
    return res;
  }
  var SAVE_KEY = 'deadworld.save1', demo = false;
  function saveGame() {
    if (window.DWPwa && window.DWPwa.updating) return false;
    if (!gameActive || demo) return false;
    lastSaveTick = base.tick;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, seed: base.seed, tick: base.tick, acts: acts })); return true; } catch (e) { return false; }
  }
  function loadSave() { try { var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 && Array.isArray(s.acts) ? s : null; } catch (e) { return null; } }
  function resetView() { fly = null; flyHome = null; cam.x = -2 * G.cellPx; cam.y = 0; zoomI = 1; confirmer.reset(); setMode(null); closeRoomPanel(); }
  function newGame() { demo = false; setBase(new S.Base({ seed: +(qs.get('seed') || 1), settings: settings })); acts = []; gameActive = true; resetView(); saveGame(); draw(); }
  function continueGame() {
    var sv = loadSave(); if (!sv) return { ok: false };
    var t0 = performance.now(), b = new S.Base({ seed: sv.seed, settings: settings }), applied = 0;
    sv.acts.forEach(function (a) { if (a.t > b.tick) b.runTicks(a.t - b.tick); if (applyAct(b, a)) applied++; });
    if (sv.tick > b.tick) b.runTicks(sv.tick - b.tick);
    demo = false; setBase(b); acts = sv.acts.slice(); gameActive = true; resetView(); lastSaveTick = b.tick; draw();
    return { ok: true, acts: sv.acts.length, applied: applied, tick: b.tick, ms: Math.round(performance.now() - t0) };
  }

  function loadDemo() {
    if (PUBLIC || !window.DWDemoBase) return false;
    demo = true; setBase(window.DWDemoBase.build(settings)); acts = []; gameActive = true; resetView(); draw(); return true;
  }
  window.addEventListener('pagehide', function () { saveGame(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveGame(); });
  function clockHeld() { return !!(window.DWStart && window.DWStart.holdsClock()); }
  function inputBlocked() { return base.menuOpen || !!(window.DWStart && window.DWStart.blocksInput()); }

  var confirmer = new GZ.Confirmer();
  function setMode(m) {
    mode = m; confirmer.reset();
    document.querySelectorAll('button[data-mode]').forEach(function (o) { o.classList.toggle('on', o.dataset.mode === mode); });
    emit('mode', mode); draw();
  }
  ['bDig', 'bRoom', 'bStairs'].forEach(function (id) {
    var b = document.getElementById(id);
    b.onclick = function () { setMode(mode === b.dataset.mode ? null : b.dataset.mode); };
  });

  var elRP = document.getElementById('roomPanel'), rpRoom = null;
  function roomAt(f, x) { for (var i = 0; i < base.rooms.length; i++) { var r = base.rooms[i]; if (r.f === f && x >= r.x && x < r.x + r.w) return r; } return null; }
  function fillRoomPanel() {
    if (!rpRoom) return;
    elRP.dataset.type = rpRoom.type; elRP.classList.toggle('cc', rpRoom.type === 'command center' && !teamStep);
    document.getElementById('rpTitle').textContent = rpRoom.type.charAt(0).toUpperCase() + rpRoom.type.slice(1);
    document.getElementById('rpJob').textContent = L.roomJobs[rpRoom.type] || '';
    document.getElementById('rpWorkers').textContent = L.room.workers + ': ' + rpRoom.specialists.length;
  }
  function openRoomPanel(r, via) { rpRoom = r; document.getElementById('rpMsg').textContent = ''; fillRoomPanel(); elRP.classList.add('open'); emit('roomInfo', { id: r.id, type: r.type, via: via }); }
  function closeRoomPanel() { rpRoom = null; if (elRP) elRP.classList.remove('open', 'cc'); closeTeam(); emit('roomClose'); }
  document.getElementById('rpClose').onclick = function () { closeRoomPanel(); flyBack(); };
  document.getElementById('rpAdd').onclick = function () {
    if (!rpRoom || inputBlocked()) return;
    var ok = doAct({ k: 'staff', room: rpRoom.id, n: rpRoom.specialists.length + 1 });
    document.getElementById('rpMsg').textContent = ok ? '' : L.room.noFree; fillRoomPanel();
    if (ok) emit('assign', { id: rpRoom.id });
  };

  var elPK = document.getElementById('roomPicker'), pickerAt = null;
  function openPicker(f, x) {
    pickerAt = { f: f, x: x }; elPK.innerHTML = '';
    var h = document.createElement('b'); h.textContent = L.picker.title; elPK.appendChild(h);
    ROOM_TYPES.forEach(function (t) {
      var b = document.createElement('button'); b.textContent = t.charAt(0).toUpperCase() + t.slice(1); b.dataset.type = t;
      b.onclick = function () { pickRoom(t); }; elPK.appendChild(b);
    });
    var c = document.createElement('button'); c.id = 'pkCancel'; c.textContent = L.picker.cancel; c.onclick = function () { closePicker(); draw(); }; elPK.appendChild(c);
    elPK.classList.add('open'); emit('picker', { f: f, x: x, types: ROOM_TYPES.slice() });
  }
  function closePicker() { pickerAt = null; elPK.classList.remove('open'); confirmer.reset(); }
  function pickRoom(t) {
    if (!pickerAt) return null; var a = { k: 'room', f: pickerAt.f, x: pickerAt.x, type: t }; closePicker();
    var res = doAct(a); if (!res) emit('bad', a); draw(); return res;
  }

  var fly = null, flyHome = null, FLY_MS = 450;
  function roomCenter(r) { return { x: (r.x + r.w / 2) * G.cellPx, y: G.skyPx + r.f * G.floorPx + G.floorPx / 2 }; }
  function viewCenter() { var z = zf(); return { x: cam.x + view.w / z / 2, y: cam.y + view.h / z * 0.32 }; }
  function camFor(c, zi) { var z = ZOOMS[zi]; return { x: Math.round(c.x - view.w / z / 2), y: Math.max(0, Math.round(c.y - view.h / z * 0.32)) }; }
  function startFly(toC, toZi, done) {
    var fromC = viewCenter();
    fly = { t0: null, from: fromC, to: toC, z0: zoomI, z1: toZi, done: done };
    if (selftest) { while (fly) flyStep((fly.t0 || 0) + FLY_MS + 1); }
  }
  function flyStep(t) {
    if (!fly) return; if (fly.t0 == null) fly.t0 = t;
    var p = Math.min(1, (t - fly.t0) / FLY_MS), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    var zi = Math.round(fly.z0 + (fly.z1 - fly.z0) * e);
    if (zi !== zoomI) { if (LK.async) { if (prevZi != null && prevZi !== zoomI) caches[prevZi].clear(); prevZi = zoomI; } zoomI = zi; emit('zoom', zoomI); }
    var c = { x: fly.from.x + (fly.to.x - fly.from.x) * e, y: fly.from.y + (fly.to.y - fly.from.y) * e }, k = camFor(c, zoomI); cam.x = k.x; cam.y = k.y;
    if (p >= 1) { var d = fly.done; fly = null; if (d) d(); }
  }
  function flyToRoom(r, done) {
    if (!flyHome) flyHome = { c: viewCenter(), zi: zoomI };
    startFly(roomCenter(r), ZOOMS.length - 1, done);
  }
  function flyBack() { if (!flyHome) return; var h = flyHome; flyHome = null; startFly(h.c, h.zi, function () { emit('flyBack', zoomI); }); }

  var elTeam = document.getElementById('teamPanel'), teamStep = null, team = [], teamChoice = null;
  function barracks() { for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].type === 'barracks') return base.rooms[i]; return null; }
  function chooseMission(kind) {
    var b = barracks(); if (!b || !rpRoom || rpRoom.type !== 'command center') return false;
    teamChoice = kind; team = []; elRP.classList.remove('open', 'cc'); rpRoom = null;
    startFly(roomCenter(b), ZOOMS.length - 1, function () { teamStep = 'pick'; fillTeam(); emit('teamPick', { choice: kind, room: b.id }); });
    return true;
  }
  function closeTeam() { teamStep = null; team = []; teamChoice = null; if (elTeam) elTeam.classList.remove('open'); }
  function teamPeople() { return base.people.filter(function (p) { return p.alive; }); }
  function fillTeam() {
    elTeam.innerHTML = ''; if (!teamStep) { elTeam.classList.remove('open'); return; }
    elTeam.dataset.step = teamStep; elTeam.dataset.choice = teamChoice;
    var h = document.createElement('b'); h.textContent = teamStep === 'pick' ? L.team.pick : L.team.next; elTeam.appendChild(h);
    var list = document.createElement('div'); list.className = 'tlist'; elTeam.appendChild(list);
    var ppl = teamPeople();
    ppl.forEach(function (p, i) {
      if (teamStep === 'loadout' && team.indexOf(p.id) < 0) return;
      var b = document.createElement('button'), on = team.indexOf(p.id) >= 0; b.dataset.pid = p.id;
      b.textContent = L.team.person.replace('{n}', String(i + 1)) + (teamStep === 'loadout' ? ': ' + (p.armed ? L.team.rifle : L.team.noWeapon) : '');
      b.classList.toggle('on', on && teamStep === 'pick');
      if (teamStep === 'pick') b.onclick = function () { toggleTeam(p.id); }; else b.disabled = true;
      list.appendChild(b);
    });
    function btn(id, t, fn, dis) { var b = document.createElement('button'); b.id = id; b.textContent = t; b.onclick = fn; b.disabled = !!dis; elTeam.appendChild(b); return b; }
    if (teamStep === 'pick') btn('tmNext', L.team.next, function () { if (team.length >= 1 && team.length <= 4) { teamStep = 'loadout'; fillTeam(); emit('teamLoadout', team.slice()); } }, team.length < 1 || team.length > 4);
    else { btn('tmBack', L.team.back, function () { teamStep = 'pick'; fillTeam(); }); btn('tmSend', L.team.send, function () {}, true); }
    btn('tmClose', L.room.close, function () { closeTeam(); flyBack(); });
    elTeam.classList.add('open');
  }
  function toggleTeam(id) { var i = team.indexOf(id); if (i >= 0) team.splice(i, 1); else if (team.length < 4) team.push(id); fillTeam(); return team.slice(); }
  ['explore', 'easy', 'medium', 'hard'].forEach(function (k) {
    var b = document.getElementById('cc' + k.charAt(0).toUpperCase() + k.slice(1));
    b.textContent = k === 'explore' ? L.command.explore : L.command.mission + ': ' + L.command[k];
    b.onclick = function () { if (!inputBlocked()) chooseMission(k); };
  });

  function cellAtCss(x, y) {
    var r = canvas.getBoundingClientRect(), z = zf();
    var wx = (x - r.left) * view.dpr / z + cam.x, wy = (y - r.top) * view.dpr / z + cam.y - G.skyPx;
    var f = Math.floor(wy / G.floorPx), cx = Math.floor(wx / G.cellPx);
    return f >= 0 ? { f: f, x: cx } : null;
  }
  function tapAtCss(x, y) {
    if (inputBlocked() || fly || pickerAt) return;
    var c = cellAtCss(x, y); if (!c) return;
    if (mode) {
      var res = confirmer.tapCell(mode, c.f, c.x);
      if (res.kind === 'confirm' && mode === 'room') { if (base.canPlaceRoom(c.f, c.x, 2)) openPicker(c.f, c.x); else emit('bad', { k: 'room', f: c.f, x: c.x }); }
      else if (res.kind === 'confirm') { var a = { k: mode, f: c.f, x: c.x }; if (!doAct(a)) emit('bad', a); }
      else emit('highlight', res);
      draw(); return;
    }
    var rm = roomAt(c.f, c.x); if (rm) flyToRoom(rm, function () { openRoomPanel(rm, 'tap'); }); else closeRoomPanel();
  }
  function setZoom(i, cx, cy) {
    i = Math.max(0, Math.min(ZOOMS.length - 1, i)); if (i === zoomI) return;
    var r = canvas.getBoundingClientRect(), sx = ((cx == null ? r.left + r.width / 2 : cx) - r.left) * view.dpr, sy = ((cy == null ? r.top + r.height / 2 : cy) - r.top) * view.dpr;
    var zo = zf(), wx = sx / zo + cam.x, wy = sy / zo + cam.y;
    if (LK.async) { if (prevZi != null && prevZi !== zoomI) caches[prevZi].clear(); prevZi = zoomI; var oc = caches[zoomI]; Array.from(oc.pending.keys()).forEach(function (k) { oc.cancel(k); }); } zoomI = i; var zn = zf();
    cam.x = Math.round(wx - sx / zn); cam.y = Math.max(0, Math.round(wy - sy / zn));
    emit('zoom', zoomI); draw();
  }
  var rec = new GZ.Recognizer({
    onTap: tapAtCss,
    onLongPress: function (x, y) { if (inputBlocked()) return; var c = cellAtCss(x, y), rm = c && roomAt(c.f, c.x); if (rm) openRoomPanel(rm, 'long-press'); },
    onPan: function (dx, dy) { var z = zf(); cam.x = Math.round(cam.x - dx * view.dpr / z); cam.y = Math.max(0, Math.round(cam.y - dy * view.dpr / z)); },
    onPinchEnd: function (ratio, cx, cy) { setZoom(zoomI + GZ.pinchStep(ratio), cx, cy); }
  });
  function pev(e) { return { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }
  canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} rec.down(pev(e)); });
  canvas.addEventListener('pointermove', function (e) { rec.move(pev(e)); });
  canvas.addEventListener('pointerup', function (e) { rec.up(pev(e)); });
  canvas.addEventListener('pointercancel', function (e) { rec.cancel(pev(e)); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    var s = G.cellPx; if (e.key === 'ArrowLeft') cam.x -= s; if (e.key === 'ArrowRight') cam.x += s; if (e.key === 'ArrowUp') cam.y = Math.max(0, cam.y - s); if (e.key === 'ArrowDown') cam.y += s;
    if (e.key === 'Escape') setMenu(!base.menuOpen);
    if (e.key === '+' || e.key === '=') setZoom(zoomI + 1); if (e.key === '-') setZoom(zoomI - 1);
  });

  var last = null;

  document.addEventListener('visibilitychange', function () { last = null; });
  window.addEventListener('pageshow', function () { last = null; });
  function frame(t) {
    if (last != null && !clockHeld()) base.update(t - last);
    last = t; tickerFrame(t); flyStep(t); draw();
    if (gameActive && base.tick - lastSaveTick >= 100) saveGame();
    if (rpRoom) fillRoomPanel();
    if (!selftest) requestAnimationFrame(frame);
  }

  var selftest = !!qs.get('selftest');
  resize(); requestAnimationFrame(function () { resize(); draw(); });
  var scene = qs.get('scene');
  if (scene === 'dig') { base.dig(1, base.stairsX + 5); base.dig(1, base.stairsX + 6); base.runTicks(base.ticksPerShift() / 8 * 7); base.placeRoom('test room', 1, base.stairsX - 4, 2); base.runTicks(400); cam.y = G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (scene === 'wave') setBase(S.scriptedWaveScenario(+(qs.get('seed') || 3), settings, +(qs.get('waveTicks') || 60)));
  if (scene === 'wave') { var zs = base.zombies.filter(function (z) { return z.alive; }).sort(function (a, b) { return a.x - b.x; }); if (zs.length) cam.x = (zs[zs.length - 1].x - 12) * G.cellPx; }
  if (scene === 'menu') setMenu(true);
  if (scene === 'deep') { cam.y = 2 * G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (qs.get('camx')) cam.x = +qs.get('camx'); if (qs.get('camy')) cam.y = +qs.get('camy');

  window.DWApp = { get base() { return base; }, get ticker() { return ticker; }, cam: cam, view: view, get cache() { return cache; }, draw: draw, setMenu: setMenu, ctx: ctx, canvas: canvas, frame: frame,
    showLine: showLine, lineFits: lineFits, resize: resize, canvasLabelLines: canvasLabelLines, chunkOpts: chunkOpts, setBase: setBase, STICKER_AT: STICKER_AT, get stickerReady() { return !!sticker; },

    on: function (n, fn) { (listeners[n] = listeners[n] || []).push(fn); }, newGame: newGame, continueGame: continueGame, hasSave: function () { return !!loadSave(); },
    saveGame: saveGame, get gameActive() { return gameActive; }, get acts() { return acts; }, get mode() { return mode; }, setMode: setMode, get zoomIndex() { return zoomI; }, ZOOMS: ZOOMS, setZoom: setZoom,
    gestures: rec, confirmer: confirmer, get ovCache() { return ovCache; }, get closeCache() { return closeCache; }, caches: caches, chunkOptsZ: chunkOptsZ, get lastUnready() { return lastUnready; }, get maxUnreadyRun() { return maxUnreadyRun; }, resetUnready: function () { maxUnreadyRun = 0; unreadyRun = 0; },
    get lastPhases() { return lastPhases; },
    setBakeAsync: function (on) { var r = LK.setAsync(on); caches.forEach(function (c) { c.clear(); }); return r; }, get bakeAsync() { return LK.async; },
    allReady: function () { return lastUnready === 0 && !(lastPeople && lastPeople.spriteFallbacks) && !LK.spritesPending && !caches[zoomI].busy(); }, textureBytesAll: textureBytesAll, textureBytesZ: textureBytesZ, get memPeakZ() { return memPeakZ.slice(); }, get lastPeople() { return lastPeople; },
    loadDemo: loadDemo, get demo() { return demo; }, PUBLIC: PUBLIC, get memPeak() { return memPeak; }, resetMemPeak: function () { memPeak = 0; memPeakZ = [0, 0, 0]; }, closeRoomPanel: closeRoomPanel, get roomPanelRoom() { return rpRoom; }, clockHeld: clockHeld,
    screenRect: function (f, x, w) { var r = canvas.getBoundingClientRect(), xy = worldToScreen(f, x); return { left: r.left + xy[0] / view.dpr, top: r.top + xy[1] / view.dpr, width: S2((w || 1) * G.cellPx) / view.dpr, height: S2(G.floorPx) / view.dpr }; },
    roomRect: function (i) { var rm = base.rooms[i || 0]; return rm ? DWApp.screenRect(rm.f, rm.x, rm.w) : null; },
    openPicker: openPicker, pickRoom: pickRoom, get pickerAt() { return pickerAt; }, ROOM_TYPES: ROOM_TYPES, flyToRoom: flyToRoom, get flying() { return !!fly; }, chooseMission: chooseMission, toggleTeam: toggleTeam, get teamStep() { return teamStep; }, get team() { return team.slice(); }, barracks: barracks,
    lookAt: function (f, x) { fly = null; var z = zf(); cam.x = Math.round(x * G.cellPx + G.cellPx / 2 - view.w / z / 2); cam.y = Math.max(0, Math.round(G.skyPx + f * G.floorPx + G.floorPx / 2 - view.h / z / 2)); draw(); },
    tutorialCells: function () {
      var sx = base.stairsX, dig = null, build = null, i;
      for (i = 1; i <= 8 && !dig; i++) { if (base.canDig(1, sx + i)) dig = { f: 1, x: sx + i }; else if (base.canDig(1, sx - i)) dig = { f: 1, x: sx - i }; }
      for (i = 1; i <= 6 && !build; i++) { if (base.canPlaceRoom(1, sx + i, 2)) build = { f: 1, x: sx + i }; else if (base.canPlaceRoom(1, sx - i - 1, 2)) build = { f: 1, x: sx - i - 1 }; }
      return { dig: dig, build: build };
    } };
  tickerFrame(); draw();

  if (selftest) {
    window.DWSelftest = function () {
      var out = {}, b0 = base;
      out.label = document.getElementById('label').textContent.indexOf('look-r8 test build') >= 0 && document.getElementById('label').textContent.indexOf('not the stack pick') >= 0;

      var rect = canvas.getBoundingClientRect();
      out.dpr = window.devicePixelRatio; out.cssW = rect.width; out.cssH = rect.height; out.backingW = canvas.width; out.backingH = canvas.height;
      out.backingIsCssTimesDpr = Math.abs(canvas.width - rect.width * out.dpr) < 0.05 && Math.abs(canvas.height - rect.height * out.dpr) < 0.05;
      out.canvasTopDevicePx = rect.top * out.dpr; out.canvasLeftDevicePx = rect.left * out.dpr;
      out.canvasRightDevicePx = rect.right * out.dpr; out.canvasBottomDevicePx = rect.bottom * out.dpr;
      function whole(v) { return Math.abs(v - Math.round(v)) <= 0.001; }
      out.canvasOnWholeDevicePx = whole(out.canvasTopDevicePx) && whole(out.canvasLeftDevicePx) && whole(out.canvasRightDevicePx) && whole(out.canvasBottomDevicePx);
      out.observedDevicePxBox = view.observed; out.backingCorrected = view.backingCorrected || 0; out.observerError = view.observerError || null;
      out.backingMatchesObservedBox = !!view.observed && view.observed.w === canvas.width && view.observed.h === canvas.height;
      out.imageSmoothingEnabled = ctx.imageSmoothingEnabled;
      var cssIR = getComputedStyle(canvas).imageRendering; out.cssImageRendering = cssIR;
      out.cssPixelatedOrCrisp = cssIR === 'pixelated' || cssIR === 'crisp-edges';
      out.cssFilter = getComputedStyle(canvas).filter;

      draw();
      var st = window.DWTestSticker, id = ctx.getImageData(STICKER_AT.x, STICKER_AT.y, st.w, st.h);
      var bin = ''; for (var i = 0; i < id.data.length; i++) bin += String.fromCharCode(id.data[i]);
      out.stickerDrawnRGBA_b64 = btoa(bin); out.stickerAt = STICKER_AT; out.stickerW = st.w; out.stickerH = st.h; out.stickerSha256 = st.sha256;

      last = null; var tv = 200000; frame(tv); var tv0 = b0.tick; frame(tv + 60000); out.gapWithoutVisibilityEventTicks = b0.tick - tv0;
      tv += 60000; frame(tv); tv0 = b0.tick; document.dispatchEvent(new Event('visibilitychange')); frame(tv + 60000); out.gapAfterVisibilityEventTicks = b0.tick - tv0;
      frame(tv + 60100); out.ticksOnNextFrame = b0.tick - tv0;
      last = null;

      var cl = canvasLabelLines(); out.canvasLabelRows = cl.lines.length; out.canvasLabelFits = cl.widths.every(function (w) { return w <= cl.max; }) && cl.lines.join(' ') === CANVAS_LABEL;

      var t = 1000; frame(t); var tick0 = b0.tick;
      document.getElementById('bMenu').click();
      for (i = 0; i < 300; i++) { t += 100; frame(t); }
      out.menuTicksAdvanced = b0.tick - tick0;
      document.getElementById('bClose').click();
      var tick1 = b0.tick; for (i = 0; i < 50; i++) { t += 100; frame(t); }
      out.afterCloseTicksAdvanced = b0.tick - tick1;

      (function () {
        var rb = new S.Base({ seed: 5, settings: { breakdownOddsPerRoomPerDay: 0 } }); setBase(rb); rb.runTicks(10);
        ticker.showPlaceholders = true;
        var realPerfNow = performance.now, realDateNow = Date.now, fake = rb.tick * rb.settings.tickRealMs, dateBase = realDateNow.call(Date);
        try {
          performance.now = function () { return fake; }; Date.now = function () { return dateBase + fake; };
          tickerFrame();
          ticker.current = { id: 'HOLD', text: 'r5 R1 held line', placeholder: false, status: false }; ticker.currentSince = baseMs(); shownMsg = null;
          rb.breakRoom(rb.rooms[1]); tickerFrame();
          function snap() { return JSON.stringify({ q: ticker.queue.map(function (m) { return [m.id, m.queuedAt, m.n]; }), d: ticker.dropped.length, cur: ticker.current && ticker.current.id }); }
          var before = snap(), q0 = ticker.queue.map(function (m) { return m.id; });
          out.p1WiringTk09Queued = q0.indexOf('TK-09') >= 0;
          document.getElementById('bMenu').click();
          var tick0w = rb.tick; last = null; frame(fake);
          for (var k = 1; k <= 1200; k++) { fake += 100; frame(fake); }
          out.p1WiringFrameSpanMs = 120000; out.p1WiringTicksWhileMenu = rb.tick - tick0w;
          out.p1WiringQueueBefore = before; out.p1WiringQueueAfter = snap();
          out.p1WiringUnchanged = out.p1WiringTk09Queued && before === out.p1WiringQueueAfter && rb.tick === tick0w;
          document.getElementById('bClose').click();
        } finally { performance.now = realPerfNow; Date.now = realDateNow; last = null; setBase(b0); }
      })();

      cam.x = 0; cam.y = 0; draw(); var near = Array.from(cache.loaded.keys());
      out.chunksLoadedAtStart = near.length; out.textureMBAtStart = +(cache.textureBytes() / 1048576).toFixed(1);
      cam.x = 400 * G.cellPx; cam.y = 30 * G.floorPx; draw();
      var vc = C.visibleChunks(cam, view, chunkOpts(), G), want = new Set(vc.wanted);
      out.loadedOutsideWanted = Array.from(cache.loaded.keys()).filter(function (k) { return !want.has(k); }).length;
      out.nearChunksStillLoaded = near.filter(function (k) { return cache.loaded.has(k); }).length;
      out.loadedNow = cache.loaded.size; out.onScreenNow = vc.onScreen.length; out.textureMBNow = +(cache.textureBytes() / 1048576).toFixed(1);

      var ob = new S.Base({ seed: 4242 }), ctl = new S.Base({ seed: 4242 });
      setBase(ob); [ob, ctl].forEach(function (b) { var r = b.rooms[3]; r.trackIdle = true; b.staffRoom(r, 3, false); });
      var room = ob.rooms[3], rk = C.chunkKeyFor(room.f, room.x, chunkOpts());
      cam.x = 500 * G.cellPx; cam.y = 40 * G.floorPx; draw();
      out.offscreenChunkLoadedBefore = cache.loaded.has(rk);
      var out0 = room.output, everLoaded = false; last = null; t = 50000;
      for (i = 0; i < 3000; i++) { t += 100; frame(t); if (cache.loaded.has(rk)) everLoaded = true; }
      ctl.runTicks(ob.tick);
      out.offscreenTicks = ob.tick; out.offscreenOutputGain = room.output - out0; out.offscreenChunkEverLoaded = everLoaded;
      out.offscreenMatchesControl = room.output === ctl.rooms[3].output && room.workTicks === ctl.rooms[3].workTicks && room.idleTicks === ctl.rooms[3].idleTicks;
      ob.settings.breakdownOddsPerRoomPerDay = 1; var toDay = ob.ticksPerDay() - (ob.tick % ob.ticksPerDay()) + 2;
      for (i = 0; i < toDay; i++) { t += 100; frame(t); if (cache.loaded.has(rk)) everLoaded = true; }
      out.brokeWhileUnloaded = room.broken && !everLoaded && !cache.loaded.has(rk);
      cam.x = room.x * G.cellPx - 64; cam.y = 0; draw();
      var pic = cache.loaded.get(rk), lx = (room.x - Math.floor(room.x / chunkOpts().chunkW) * chunkOpts().chunkW) * G.cellPx, ly = (room.f % chunkOpts().chunkFloors) * G.floorPx;
      var bp = LK.BROKEN_PROBE, px = pic ? pic.canvas.getContext('2d').getImageData(lx + bp.x, ly + bp.y + (room.f === 0 ? 40 : 0), 1, 1).data : null;
      out.brokenShownOnReturn = !!pic && pic.sig.indexOf(room.id + 'B') >= 0 && !!px && px[0] > 150 && px[1] < 80 && px[2] < 80;
      setBase(b0); cam.x = -2 * G.cellPx; cam.y = 0; draw();
      out.smoothingAfterDraw = ctx.imageSmoothingEnabled;
      return out;
    };
    window.DWTickerFit = function (texts) {
      return texts.map(function (tx) { showLine({ text: tx, id: 'fit', placeholder: tx.indexOf('PLACEHOLDER') === 0 }); elLine.classList.remove('roll');   var f = lineFits(); f.len = tx.length; f.shown = elLine.textContent === tx; return f; });
    };
    window.DWLayout = function () {
      var lb = document.getElementById('label'), hudEl = document.getElementById('hud');
      return { innerW: window.innerWidth, innerH: window.innerHeight, dpr: window.devicePixelRatio, labelFits: lb.scrollWidth <= lb.clientWidth + 0.5 && lb.scrollHeight <= lb.clientHeight + 0.5,
        hudFits: hudEl.scrollWidth <= hudEl.clientWidth + 0.5 && hudEl.scrollHeight <= hudEl.clientHeight + 0.5, topBarsCss: elTop.getBoundingClientRect().height, tickerStripCss: elTicker.clientHeight,
        canvasTopDev: canvas.getBoundingClientRect().top * window.devicePixelRatio, canvasH: canvas.height };
    };
    document.title = 'SELFTEST READY';
  } else {
    requestAnimationFrame(frame);
  }
})();

