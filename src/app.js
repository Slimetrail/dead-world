(function () {
  'use strict';

  var CAM = window.DWCamera, S = window.DWPageBase, GR = window.DWGrid, DT = window.DWData, C = window.DWChunks, T = window.DWTicker, G = C.GEOM, GZ = window.DWGestures, L = window.DWLines;

  var LK = window.DWLook, LZ = LK.ZOOMS, ZOOMS = LZ.map(function (z) { return z.s; }), zoomI = 1;
  function zf() { return ZOOMS[zoomI]; }

  var STOPS = CAM.stops(), stopI = CAM.defaultIndex();
  function stopNative(i) { var st = STOPS[i]; return st === 'fit' ? fitNative() : Math.max(0, ZOOMS.indexOf(st)); }
  function baseWorld() { var b = base.bounds(); return { x0: b.baseMinX * G.cellPx, x1: (b.baseMaxX + 1) * G.cellPx, y1: G.skyPx + (b.maxF + 1) * G.floorPx }; }
  function fitNative() { var w = baseWorld(), n = 0, i; for (i = 0; i < ZOOMS.length; i++) if ((w.x1 - w.x0) * ZOOMS[i] <= view.w && w.y1 * ZOOMS[i] <= view.h) n = i; return n; }
  function fitCam(zi) { var w = baseWorld(), z = ZOOMS[zi]; return { x: Math.round(w.x0 - (view.w / z - (w.x1 - w.x0)) / 2), y: 0 }; }
  function stopOfNative(zi) { var i = STOPS.indexOf(ZOOMS[zi]); return i < 0 ? stopI : i; }
  function setStop(i) {
    i = ((i % STOPS.length) + STOPS.length) % STOPS.length; var zi = stopNative(i); fly = null; flyHome = null;
    if (zi !== zoomI) setZoom(zi); stopI = i; if (STOPS[i] === 'fit') { var k = fitCam(zoomI); cam.x = k.x; cam.y = k.y; } showZoomLabel(); emit('stop', i); draw(); return i;
  }
  function S2(v) { return Math.round(v * zf()); }
  var PUBLIC = document.documentElement.getAttribute('data-public') === '1';
  var qs = new URLSearchParams(PUBLIC ? '' : location.search);
  var SPEED = window.DWClock.speedFromSearch(location.search, PUBLIC);
  var CLEAN = !!qs.get('clean');
  var R2POS = !!qs.get('r2pos');

  var HALFPX = +(qs.get('halfpx') || 0);
  var STRETCH = !!qs.get('stretch');

  var NEW_W = GR.widthFor('other');
  var base, ticker;
  function setBase(b) { base = b; warnIndex = 0; seedWarned = false; if (warnBar) warnBar.classList.remove('open'); if (buildMsg) buildMsg.classList.remove('open'); if (typeof caches !== 'undefined' && caches) caches.forEach(function (c) { c.clear(); }); ticker = new T.Ticker({ seed: b.seed, showPlaceholders: b.settings.tickerShowPlaceholders  , cfg: T.Ticker.cfgFromSettings(b.settings) }); ticker.consume(base); shownMsg = null; }
  function baseMs() { return base.tick * base.settings.tickRealMs; }
  var shownMsg = null;
  var cache = null, caches = null;
  setBase(new S.Base({ seed: +(qs.get('seed') || 1) }));
  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var cam = { x: -2 * G.cellPx, y: 0 }, mode = null, view = { w: 0, h: 0, cssW: 0, cssH: 0, dpr: 1, topDev: 0, observed: null };
  var elGM = document.getElementById('gameMenu'), elMenuBtn = document.getElementById('menuBtn'), elMenuClock = document.getElementById('menuClock');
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
    elMenu.style.top = (topDev / dpr) + 'px'; if (elGM) elGM.style.top = (topDev / dpr) + 'px';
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
  function textureBytesZ(zi) { return caches[zi].textureBytes() + (zi === ZOOMS.length - 1 && focusRoom && zoomI === zi ? caches[1].textureBytes() : 0) + LK.spriteBytes[zi] + (window.DWRoomArtR4 ? DWRoomArtR4.bytes(zi) : 0); }
  function textureBytesAll() { return caches[0].textureBytes() + caches[1].textureBytes() + caches[2].textureBytes() + LK.spriteBytesAll() + (window.DWRoomArtR4 ? DWRoomArtR4.bytes(zoomI) : 0); }

  function worldToScreen(f, x) { var z = zf(); return [Math.round((x * G.cellPx - cam.x) * z), Math.round((G.skyPx + f * G.floorPx - cam.y) * z)]; }
  function onScreen(sx, sy) { var z = zf(); return sx > -G.cellPx * z && sx < view.w && sy > -G.floorPx * z && sy < view.h; }

  var sticker = null, STICKER_AT = { x: 64, y: 64 };
  if (window.DWTestSticker) { var im = new Image(); im.onload = function () { sticker = im; }; im.src = window.DWTestSticker.dataUrl; }
  var showSticker = (!!qs.get('sticker') || !!qs.get('selftest')) && !CLEAN;

  function freePlaceholders(rects) {
    var pc = caches[prevZi], po = chunkOptsZ(prevZi);
    Array.from(pc.loaded.keys()).forEach(function (pk) {
      var q = pk.split(':'), px0 = +q[1] * po.chunkW * G.cellPx, py0 = G.skyPx + +q[0] * po.chunkFloors * G.floorPx, pw = po.chunkW * G.cellPx, ph = po.chunkFloors * G.floorPx;
      if (!rects.some(function (r) { return !(px0 >= r[0] + r[2] || px0 + pw <= r[0] || py0 >= r[1] + r[3] || py0 + ph <= r[1]); })) pc.invalidate(pk);
    });
  }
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

  var focusRoom = null, flyK = 1;
  function focusOn() { return !!focusRoom && zoomI === ZOOMS.length - 1; }
  var inZoomFrame = false;
  function drawZoomFrame() {
    var vw = view.w, vh = view.h; view.w = Math.ceil(vw / flyK); view.h = Math.ceil(vh / flyK); inZoomFrame = true;
    ctx.save(); ctx.setTransform(flyK, 0, 0, flyK, 0, 0);
    try { draw(); } finally { ctx.restore(); view.w = vw; view.h = vh; inZoomFrame = false; }
  }
  function focusKey(k, o) { var p = k.split(':'), r = focusRoom, f0 = +p[0] * o.chunkFloors, x0 = +p[1] * o.chunkW; return r.f >= f0 && r.f < f0 + o.chunkFloors && r.x < x0 + o.chunkW && r.x + r.w > x0; }
  function drawFocusBackdrop(z) {
    var bc = caches[1], bo = chunkOptsZ(1);
    bc.loaded.forEach(function (pic, pk) {
      var q = pk.split(':'), px0 = +q[1] * bo.chunkW * G.cellPx, py0 = G.skyPx + +q[0] * bo.chunkFloors * G.floorPx, pw = bo.chunkW * G.cellPx, ph = bo.chunkFloors * G.floorPx;
      var x = Math.round((px0 - cam.x) * z), y = Math.round((py0 - cam.y) * z), w = Math.round(pw * z), h = Math.round(ph * z);
      if (x > view.w || y > view.h || x + w < 0 || y + h < 0) return;
      ctx.drawImage(pic.canvas, x, y, w, h);
    });
    ctx.fillStyle = 'rgba(6,7,10,0.62)'; ctx.fillRect(0, 0, view.w, view.h);
  }
  function draw() {
    if (window.DWCloseup && DWCloseup.covering) return;
    if (flyK !== 1 && !inZoomFrame) return drawZoomFrame();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = LK.skyColor; ctx.fillRect(0, 0, view.w, view.h);
    var zi = zoomI, o = chunkOpts(), z = zf(), cc = caches[zi], vc, foc = focusOn();
    caches.forEach(function (c, i) { if (foc && i === 1) return; if (i !== zi && i !== prevZi) c.clear(); }); LK.freeSprites(zi);
    var tp0 = performance.now(); vc = C.visibleChunks(cam, { w: Math.ceil(view.w / z), h: Math.ceil(view.h / z) }, o, G);
    if (foc) { vc = { onScreen: vc.onScreen.filter(function (k) { return focusKey(k, o); }), wanted: [] }; drawFocusBackdrop(z); }
    var onSet = new Set(vc.onScreen), ring = foc ? [] : ringAhead(vc.onScreen, cam.x - lastCam.x, cam.y - lastCam.y, view.w / z, view.h / z); lastCam.x = cam.x; lastCam.y = cam.y;
    cc.sync(vc.onScreen.concat(vc.wanted.filter(function (k) { return !onSet.has(k); }), ring.filter(function (k) { return !onSet.has(k); })), onSet);
    var tp1 = performance.now(); cc.paint(PAINT_BUDGET_MS);
    var tp2 = performance.now(), unready = 0, unreadyRects = [];
    vc.onScreen.forEach(function (k) {
      var p = k.split(':'), pic = cc.loaded.get(k), xy = worldToScreen(+p[0] * o.chunkFloors, +p[1] * o.chunkW);
      if (pic) ctx.drawImage(pic.canvas, xy[0], xy[1]);
      else { unready++; drawPlaceholder(k, o, z); }
    });
    if (unready) vc.onScreen.forEach(function (k) { if (cc.loaded.get(k)) return; var p = k.split(':'); unreadyRects.push([+p[1] * o.chunkW * G.cellPx, G.skyPx + +p[0] * o.chunkFloors * G.floorPx, o.chunkW * G.cellPx, o.chunkFloors * G.floorPx]); });
    if (unready && prevZi != null && !(foc && prevZi === 1)) freePlaceholders(unreadyRects);
    if (window.DWRoomArtR4) DWRoomArtR4.focus = foc ? { f: focusRoom.f, x0: focusRoom.x } : null;
    var r4cells = window.DWRoomArtR4 ? DWRoomArtR4.drawCells(ctx, base, zi, function (wx, wy) { return [Math.round((wx - cam.x) * z), Math.round((wy - cam.y) * z)]; }, view, performance.now(), G) : 0;
    lastUnready = unready; unreadyRun = unready ? unreadyRun + 1 : 0; maxUnreadyRun = Math.max(maxUnreadyRun, unreadyRun);
    if (!unready && prevZi != null) { if (!(foc && prevZi === 1)) caches[prevZi].clear(); prevZi = null; }
    base.jobs.forEach(function (j) {
      var xy = worldToScreen(j.f, j.x); if (!onScreen(xy[0], xy[1])) return;
      ctx.fillStyle = '#16120b'; ctx.fillRect(xy[0] + S2(8), xy[1] + S2(G.floorPx - 52), S2(j.w * G.cellPx - 16), Math.max(2, S2(8)));
      ctx.fillStyle = LK.PAL.amber; ctx.fillRect(xy[0] + S2(8), xy[1] + S2(G.floorPx - 52), S2(Math.floor((j.w * G.cellPx - 16) * j.done / j.need)), Math.max(2, S2(8)));
    });
    var tp3 = performance.now(); lastPeople = LK.drawPeople(ctx, base, zi, function (wx, wy) { return [Math.round((wx - cam.x) * z), Math.round((wy - cam.y) * z)]; }, view, baseMs());
    if (window.DWRoomArtR4) DWRoomArtR4.drawFront(ctx, base, zi, view);
    var tp4 = performance.now(); drawHighlight();
    memPeak = Math.max(memPeak, textureBytesAll()); memPeakZ[zi] = Math.max(memPeakZ[zi], textureBytesZ(zi));
    if (showSticker && sticker) ctx.drawImage(sticker, STICKER_AT.x, STICKER_AT.y);
    if (!PUBLIC && !CLEAN) drawCanvasLabel();
    hud(vc);
    lastPhases = { sync: tp1 - tp0, paint: tp2 - tp1, blit: tp3 - tp2, people: tp4 - tp3, rest: performance.now() - tp4 };
  }

  function selValid(sel) { return sel.mode === 'dig' ? base.canDig(sel.f, sel.x) : sel.mode === 'room' ? base.canPlaceRoom(sel.f, sel.x, NEW_W) : base.cell(sel.f, sel.x).t === 'open'; }
  function drawHighlight() {
    var sel = confirmer.sel; if (!sel) return;
    var xy = worldToScreen(sel.f, sel.x), w = sel.mode === 'room' ? NEW_W : 1, lw = Math.max(2, S2(8));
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
  var elMat = document.getElementById('matCount'), elClock = document.getElementById('clock'), elStatus = document.getElementById('status');

  function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  var MODE_NAMES = { dig: 'Dig', room: 'Room', stairs: 'Stairs' };
  function hud(vc) {
    var ct = base.clockText(), dm = /^(Day \d+)\s+(Shift \d+\/\d+)/.exec(ct);
    setText(elMenuClock, (mode ? MODE_NAMES[mode] + '\n' : '') + (dm ? dm[1] + '\n' + dm[2] : ct));
    setText(elMat, PD.fill(L.hudText.materials, { n: base.world.materials }));
    if (elMenuBtn) elMenuBtn.classList.toggle('mode', !!mode);
    setText(elClock, ct + (base.menuOpen ? '  [PAUSED: menu]' : clockHeld() ? '  [PAUSED]' : ''));
    pauseLabel();
    if (elStatus && window.DWDevHud)
      setText(elStatus, window.DWDevHud.status({ base: base, levelName: T.levelName(base.lowestLevel()), nChunk: caches[zoomI].loaded.size, mb: textureBytesAll() / 1048576, dpr: view.dpr }));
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

  var warnBar = document.getElementById('warnBar'), warnIndex = 0, warnUntil = 0, seedWarned = false, WARN_HOLD_MS = 20000, buildMsg = document.getElementById('buildMsg'), buildUntil = 0;
  if (warnBar) warnBar.addEventListener('click', function () { warnBar.classList.remove('open'); });
  if (buildMsg) buildMsg.addEventListener('click', function () { buildMsg.classList.remove('open'); });

  function whyLine(why) { if (why === NO_ENGINEER) return L.build.noEngineer; if (why && typeof why === 'string') return why.charAt(0).toUpperCase() + why.slice(1); return (L.modeHints && L.modeHints.bad) || ''; }
  function refused(a) { var why = a && a.why !== undefined ? a.why : base.lastWhy; showBuildMsg(whyLine(why)); buildRefused = true; }

  var buildRefused = false, PLACE_KINDS = { dig: 1, room: 1, stairs: 1, clear: 1 };
  function clearRefused() { if (buildMsg && buildRefused) buildMsg.classList.remove('open'); buildRefused = false; }

  function liftTurn() { var t = document.getElementById('turnPhone'); if (!t) return; if (window.innerHeight <= window.innerWidth) { if (t.style.bottom) t.style.bottom = ''; return; } var top = window.innerHeight; [warnBar, buildMsg].forEach(function (e) { if (e && e.classList.contains('open')) { var r = e.getBoundingClientRect(); if (r.height > 0) top = Math.min(top, r.top); } }); var b = top < window.innerHeight ? Math.round(window.innerHeight - top + 6) + 'px' : ''; if (t.style.bottom !== b) t.style.bottom = b; }
  function showBuildMsg(text) { if (!buildMsg) return; buildRefused = false; buildMsg.textContent = text; buildMsg.classList.add('open'); buildUntil = baseMs() + 6000; emit('buildLine', { text: text }); }
  function warnFrame() {
    if (buildMsg && buildMsg.classList.contains('open') && baseMs() > buildUntil) buildMsg.classList.remove('open');
    if (!warnBar) return; var log = base.log;
    for (; warnIndex < log.length; warnIndex++) { var e = log[warnIndex]; if (e.type === 'w:cropLost') { var W = L.warn || {}; warnBar.textContent = W.rootDeath || ''; warnBar.classList.add('open'); warnUntil = baseMs() + WARN_HOLD_MS; emit('rootsWarning', { why: e.data && e.data.why }); } }

    var sf = base.seedFillingWarn ? base.seedFillingWarn() : false;
    if (sf && !seedWarned) { seedWarned = true; warnBar.textContent = (L.warn && L.warn.seedFilling) || ''; warnBar.classList.add('open'); warnUntil = baseMs() + WARN_HOLD_MS; emit('seedWarning', {}); } else if (!sf) seedWarned = false;
    if (warnBar.classList.contains('open') && baseMs() > warnUntil) warnBar.classList.remove('open');
    liftTurn(); barsLift();
  }
  function tickerFrame() {
    warnFrame(); ticker.consume(base);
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

  function pauseLabel() { var b = document.getElementById('bMenu'); if (b) setText(b, base.menuOpen ? L.hudText.resume : L.hudText.pause); }
  function setMenu(open) { if (open) base.openMenu(); else base.closeMenu(); menu.classList.toggle('open', open); pauseLabel(); }
  document.getElementById('bMenu').onclick = function () { setMenu(!base.menuOpen); };
  document.getElementById('bClose').onclick = function () { setMenu(false); };
  setText(document.getElementById('pauseTitle'), L.hudText.paused); setText(document.getElementById('bClose'), L.hudText.resume);
  var tbl = document.getElementById('settings');

  if (tbl) DT.keys().filter(function (k) { return /^(clock|shift|grid|ticker|camera|page)\./.test(k); }).forEach(function (k) { var e = DT.peek(k), tr = document.createElement('tr'); [k, JSON.stringify(e.v), e.status + ': ' + e.src].forEach(function (t) { var td = document.createElement('td'); td.textContent = t; tr.appendChild(td); }); tbl.appendChild(tr); });
  function devWave() { return null; }
  if (window.DWDevHud) window.DWDevHud.wire(devWave);

  function setGameMenu(open) {
    if (!elGM) return; open = !!open; if (open) { closeOffer(); hud(); }
    elGM.classList.toggle('open', open); if (elMenuBtn) elMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); emit('gameMenu', open);
  }

  var elZoom = document.getElementById('zoomBtn'), elTurn = document.getElementById('turnPhone');
  function stopLabel(i) { return STOPS[i] === 'fit' ? L.hud.fit : STOPS[i] + 'x'; }
  function showZoomLabel() { if (elZoom) elZoom.textContent = stopLabel(stopI); }
  if (elZoom) { elZoom.onclick = function () { if (inputBlocked()) return; setStop(stopI + 1); }; }
  if (elTurn) elTurn.textContent = L.hud.turnPhone;
  if (elMenuBtn) elMenuBtn.onclick = function () { setGameMenu(!elGM.classList.contains('open')); };
  if (elGM) elGM.addEventListener('click', function (e) { if (e.target && e.target.tagName === 'BUTTON') setGameMenu(false); });
  document.getElementById('gmClose').onclick = function () { setGameMenu(false); };

  var ROOM_TYPES = base.buildTypes();
  var acts = [], gameActive = false, lastSaveTick = 0, listeners = {};
  function emit(n, d) { (listeners[n] || []).forEach(function (fn) { try { fn(d); } catch (e) { setTimeout(function () { throw e; }); } }); }
  var NO_ENGINEER = 'no free engineer';
  function applyAct(b, a) {
    if (a.k === 'dig') return b.dig(a.f, a.x);
    if (a.k === 'room') { if (!b.footprintClear(a.f, a.x, GR.widthFor(a.type))) { b.lastWhy = L.offer.needClear; return null; }
      var need = !b.hasBuilder(); if (need && !b.pickEngineer()) { b.lastWhy = NO_ENGINEER; return null; }
      var pj = b.placeRoom(a.type, a.f, a.x); if (pj && need) { var who = b.autoBuilder(); b.lastBuilder = who ? { id: who.p.id, name: who.p.name || ('#' + who.p.id), type: a.type, vacated: who.vacated } : null; } else b.lastBuilder = null; return pj; }
    if (a.k === 'stairs') { if (b.needsClear(a.f, a.x)) { b.lastWhy = L.offer.needClear; return null; } return b.placeStairs(a.f, a.x); }
    if (a.k === 'clear') { var cl = b.clearCell(a.f, a.x); return cl && cl.ok ? cl : null; }
    if (a.k === 'kit') { var kt = b.equipKit(a.pid, a.slot, a.item); b.lastWhy = kt.ok ? null : kt.why; return kt.ok ? kt : null; }
    if (a.k === 'research') { var rr = b.game.act('research', { kind: a.kind }); b._refresh(); b.lastWhy = rr && rr.ok ? null : rr && rr.why; return rr && rr.ok ? rr : null; }
    if (a.k === 'rename') { var rn = b.rename(a.pid, a.name); b.lastWhy = rn && rn.ok ? null : rn && rn.why; return rn && rn.ok ? rn : null; }
    if (a.k === 'squadAssign') { var sa = b.assignSquad(a.slot, a.pid); b.lastWhy = sa.ok ? null : sa.why; return sa.ok ? sa : null; }
    if (a.k === 'squadRemove') { var sr = b.removeSquad(a.slot); b.lastWhy = sr.ok ? null : sr.why; return sr.ok ? sr : null; }
    if (a.k === 'sendSquad') { var ss = b.sendSquad(a.type); b.lastWhy = ss && ss.ok ? null : ss && ss.why; return ss && ss.ok ? ss : null; }
    if (a.k === 'wave') return null;
    if (a.k === 'staff') { var r = null; b.rooms.forEach(function (x) { if (x.id === a.room) r = x; }); if (!r || !r.world) return null; try { b.staffRoom(r, a.n); return r; } catch (e) { return null; } }
    if (a.k === 'assign') return b.assign(a.pid, a.room, a.shifts);
    if (a.k === 'unassign') return b.unassign(a.pid);
    if (a.k === 'upgrade') { var u = b.upgrade(a.room); return u && u.ok ? u : null; }
    if (a.k === 'destroy') { var d = b.destroy(a.room); return d && d.ok ? d : null; }
    if (a.k === 'shutoff') return b.shutOff(a.room, a.off);
    return null;
  }
  function doAct(a) {
    var res = applyAct(base, a);
    if (res) { a.t = base.tick; acts.push(a); if (PLACE_KINDS[a.k]) clearRefused(); saveGame(); emit(a.k, a); }
    return res;
  }

  var SAVE_KEY = S.SAVE_KEY, OLD_SAVE_KEY = S.OLD_SAVE_KEY, demo = false;
  function saveGame() {
    if (window.DWPwa && window.DWPwa.updating) return false;
    if (!gameActive || demo) return false;
    lastSaveTick = base.tick;
    try { localStorage.setItem(SAVE_KEY, base.saveText()); return true; } catch (e) { return false; }
  }
  function loadSave() { try { var t = localStorage.getItem(SAVE_KEY); if (!t) return null; S.Base.load(t); return t; } catch (e) { return null; } }
  function oldSaveNotice() { try { return localStorage.getItem(OLD_SAVE_KEY) !== null && !loadSave(); } catch (e) { return false; } }
  function resetView() { fly = null; flyHome = null; focusRoom = null; flyK = 1; stopI = CAM.defaultIndex(); zoomI = stopNative(stopI); var k0 = fitCam(zoomI);   cam.x = k0.x; cam.y = k0.y; showZoomLabel(); confirmer.reset(); setMode(null); closeRoomPanel(); closeOffer(); closeLoadout(); setGameMenu(false);

    closePicker(); closeupDown(); if (window.DWRoomArtR4) DWRoomArtR4.focus = null; setMenu(false); }

  function endGame() {
    var day = base.day() + 1; closeRoomPanel(); closeOffer(); closeLoadout(); setGameMenu(false); closePicker(); closeupDown(); if (window.DWRoomArtR4) DWRoomArtR4.focus = null; setMenu(false); setMode(null);
    gameActive = false; try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    if (window.DWStart) window.DWStart.openMenu();
    emit('allDead', { day: day }); draw();
  }
  function endFrame() { if (!gameActive || demo || clockHeld() || base.menuOpen) return; if (base.allDead()) endGame(); }
  function newGame() { demo = false; setBase(new S.Base({ seed: +(qs.get('seed') || 1) })); acts = []; gameActive = true; resetView(); saveGame(); draw(); }
  function continueGame() {
    var sv = loadSave(); if (!sv) return { ok: false };
    var t0 = performance.now(), b = S.Base.load(sv);
    demo = false; setBase(b); acts = []; gameActive = true; resetView(); lastSaveTick = b.tick; draw();
    return { ok: true, acts: 0, applied: 0, tick: b.tick, ms: Math.round(performance.now() - t0), snapshot: JSON.stringify(b.snapshot()) };
  }

  function loadDemo() {
    if (PUBLIC || !window.DWDemoBase) return false;
    demo = true; setBase(arguments[0] === 'all' && window.DWDemoBase.buildAll ? window.DWDemoBase.buildAll() : window.DWDemoBase.build()); base.clearAllDebris();   acts = []; gameActive = true; resetView(); draw(); return true;
  }
  window.addEventListener('pagehide', function () { saveGame(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveGame(); });
  function clockHeld() { return !!(window.DWStart && window.DWStart.holdsClock()); }
  function cuCovers() { return !!(window.DWCloseup && DWCloseup.covering); }
  function inputBlocked() { return base.menuOpen || !!(window.DWStart && window.DWStart.blocksInput()); }

  var confirmer = new GZ.Confirmer();
  function setMode(m) {

    if (m && (cuCovers() || focusRoom || rpRoom || loadoutOpen())) { closeRoomPanel(); closeLoadout(); flyBack(); }
    mode = m; confirmer.reset(); if (m) closeOffer(); if (m !== 'room') closePicker();
    document.querySelectorAll('button[data-mode]').forEach(function (o) { o.classList.toggle('on', o.dataset.mode === mode); });
    emit('mode', mode); draw();
  }
  ['bDig', 'bRoom', 'bStairs'].forEach(function (id) {
    var b = document.getElementById(id);
    b.onclick = function () { setMode(mode === b.dataset.mode ? null : b.dataset.mode); };
  });

  var elRP = document.getElementById('roomPanel'), rpRoom = null;

  function closeupState(rm) { if (rm.type !== 'medical') return null; return base.world.people.some(function (p) { return p.alive && p.bed === rm.id; }) ? 'occupied' : 'empty'; }

  var cuHist = false, cuIgnorePop = 0;
  function closeupUp(type, st) { if (!window.DWCloseup || !DWCloseup.open(type, st)) return false; if (!cuHist && window.history && history.pushState) { history.pushState({ dwCloseup: 1 }, ''); cuHist = true; } return true; }
  function closeupDown() { if (window.DWCloseup) DWCloseup.close(); if (cuHist) { cuHist = false; cuIgnorePop++; history.back(); } }
  window.addEventListener('popstate', function () {
    if (cuIgnorePop) { cuIgnorePop--; return; } if (!cuHist) return; cuHist = false;
    if (rpRoom && rpTab) { setRpTab(null); history.pushState({ dwCloseup: 1 }, ''); cuHist = true; return; }
    closeRoomPanel(); closeLoadout(); flyBack();
  });
  function roomAt(f, x) { for (var i = 0; i < base.rooms.length; i++) { var r = base.rooms[i]; if (r.f === f && x >= r.x && x < r.x + r.w) return r; } return null; }
  function workersLabel(rid) { return L.room.workers + ': ' + base.world.people.filter(function (q) { return q.alive && q.work && q.work.room === rid; }).length; }
  function fillRoomPanel() {
    if (!rpRoom) return;
    elRP.dataset.type = rpRoom.type; elRP.classList.toggle('cc', rpRoom.type === 'command center');
    document.getElementById('rpTitle').textContent = rpRoom.type.charAt(0).toUpperCase() + rpRoom.type.slice(1);
    document.getElementById('rpJob').textContent = L.roomJobs[rpRoom.type] || '';
    document.getElementById('rpWorkers').textContent = workersLabel(rpRoom.id);

    var isPlant = rpRoom.type === 'power plant'; elRP.classList.toggle('plant', isPlant);
    if (isPlant) {
      var pw = base.power(), el = document.getElementById('rpPower'), key = pw.made + '/' + pw.used;
      if (el.dataset.k !== key) {
        el.dataset.k = key; el.dataset.made = pw.made; el.dataset.used = pw.used; el.dataset.short = pw.used > pw.made ? '1' : '0';
        var parts = L.power.line.split('{used}'), sp = document.createElement('span');
        sp.textContent = pw.used + ''; if (pw.used > pw.made) sp.className = 'short';
        el.textContent = ''; el.appendChild(document.createTextNode(parts[0].replace('{made}', pw.made)));
        el.appendChild(sp); el.appendChild(document.createTextNode(parts[1].replace('{net}', (pw.net >= 0 ? '+' : '-') + Math.abs(pw.net))));
      }
    }
  }

  var PD = window.DWPanelData, elRO = document.getElementById('rpReadouts'), destroyArmed = false;
  function pbtn(id, text, fn, off) { var b = document.createElement('button'); b.id = id; b.textContent = text; b.disabled = !!off; b.onclick = function () { if (inputBlocked()) return; fn(); }; return b; }
  function panelAct(a) { var ok = doAct(a); document.getElementById('rpMsg').textContent = ok ? '' : L.panel.refused; renderPanel(true); return ok; }
  var pickShift = null;
  function workerChoices(rid, si) { return base.world.people.filter(function (q) { return q.alive && !q.mission && (!q.work || (q.work.room === rid && q.work.shifts.indexOf(si) < 0)); }); }

  var rpTab = null, elTabs = document.getElementById('rpTabs'), elView = document.getElementById('rpView');
  function tabList(info) {
    var t = [], T = L.tabs;
    if (rpRoom.type === 'command center') { ['food', 'resource', 'rescue'].forEach(function (k) { t.push({ id: k, label: L.command[k] }); }); t.push({ id: 'weapons', label: T.weapons }); }
    if (info.hasWorkers) { t.push({ id: 'people', label: T.people }); t.push({ id: 'schedule', label: T.schedule }); }
    if (rpRoom.type === 'engineering') t.push({ id: 'research', label: T.research });
    t.push({ id: 'building', label: T.building }); return t;
  }
  function setRpTab(id) { rpTab = id; pickShift = null; destroyArmed = false; document.getElementById('rpMsg').textContent = ''; renderPanel(true); emit('rpTab', { tab: id }); }
  function rpFreeFor(info) { var si = -1; info.shifts.forEach(function (sh, i) { if (si < 0 && sh.people.length < sh.cap && workerChoices(info.id, i).length) si = i; }); return si; }
  function researchState() {
    var w = base.world, rc = DT.proposed('upgrade.research'), need = DT.v(DT.v('upgrade.needPeople')), pop = w.population(), act = w.research.active.filter(function (p) { return p.kind === 'roomUpgrade'; })[0] || null;
    return { done: !!w.research.done.roomUpgrade, running: act, pct: act && act.hoursNeeded ? Math.min(99, Math.floor(act.progress / act.hoursNeeded * DT.v('engine.percent'))) : 0, cost: rc.materials, days: rc.days, need: need, pop: pop, hasEng: !!w.roomOfType('engineering'),
      slots: DT.v('research.concurrentMax') - w.research.active.length, materials: w.materials };
  }
  function renderPanel(force) {
    var info = rpRoom && PD ? PD.info(base, rpRoom.id, L.panel) : null, rs = info && rpRoom.type === 'engineering' ? researchState() : null;
    var key = info ? JSON.stringify(info) + destroyArmed + ':' + pickShift + ':' + rpTab + ':' + (rs ? JSON.stringify(rs) : '') : '';
    if (!force && elRP.dataset.pk === key) return; elRP.dataset.pk = key; elRP.classList.toggle('picking', pickShift !== null); elRP.classList.toggle('intab', !!rpTab); elRP.classList.toggle('compact', !rpTab);     elRP.dataset.tab = rpTab || '';
    elRO.textContent = ''; elTabs.textContent = ''; elView.textContent = ''; var oldBack = document.getElementById('rpBack'); if (oldBack) oldBack.remove(); if (!info) return; document.getElementById('rpWorkers').textContent = workersLabel(info.id);
    var tabs = tabList(info); if (rpTab && !tabs.some(function (x) { return x.id === rpTab; })) rpTab = null;
    if (!rpTab) {
      info.readouts.forEach(function (o) { var d = document.createElement('div'); d.className = 'ro'; d.dataset.ro = o.id; d.textContent = o.text; elRO.appendChild(d); });
      tabs.forEach(function (x) { var chip = pbtn('rpTab_' + x.id, (L.tabs.short && L.tabs.short[x.id]) || x.label, function () { if (x.id === 'weapons') { openLoadout(null, 'cc'); return; } if (L.command[x.id] && ['food', 'resource', 'rescue'].indexOf(x.id) >= 0) { openMissionCard(x.id); return; } setRpTab(x.id); }); chip.title = x.label; chip.setAttribute('aria-label', x.label); elTabs.appendChild(chip); });
      return;
    }

    function back() { var hd = document.getElementById('rpHead'), cl = document.getElementById('rpClose'); hd.insertBefore(pbtn('rpBack', L.tabs.back, function () { setRpTab(null); }), cl); }
    if (rpTab === 'people') {
      var mine = base.world.people.filter(function (q) { return q.alive && q.work && q.work.room === info.id; });
      if (!mine.length) { var e = document.createElement('div'); e.className = 'ro'; e.textContent = L.tabs.noWorkers; elView.appendChild(e); }
      mine.forEach(function (q) { var row = document.createElement('div'); row.className = 'whoRow'; row.dataset.pid = q.id;
        row.appendChild(pbtn('rpWho' + q.id, PD.personLine({ id: q.id, name: q.name || null, tired: q.tired, passedOut: !!q.passedOut }, L.panel), function () { openCard(q.id, null); }));
        row.appendChild(pbtn('rpRemove' + q.id, L.panel.remove, function () { panelAct({ k: 'unassign', pid: q.id }); })); elView.appendChild(row); });
      var si = rpFreeFor(info);
      elView.appendChild(pbtn('rpAdd', L.tabs.addWorker, function () { var s2 = rpFreeFor(info); if (s2 < 0) { document.getElementById('rpMsg').textContent = L.room.noFree; return; } pickShift = s2; document.getElementById('rpMsg').textContent = ''; renderPanel(true); emit('pickWorker', { id: info.id, shift: s2, open: true }); }, si < 0));
      if (pickShift !== null) { var pr = document.createElement('div'); pr.className = 'pickRow'; pr.id = 'rpPickShift' + pickShift; var ph = document.createElement('b'); ph.textContent = L.tabs.pickWho; pr.appendChild(ph);
        workerChoices(info.id, pickShift).forEach(function (q) { pr.appendChild(pbtn('rpPick' + q.id + '_' + pickShift, PD.personLine({ id: q.id, name: q.name || null, tired: q.tired, passedOut: !!q.passedOut }, L.panel), function () {
          var s3 = pickShift, sh2 = q.work && q.work.room === info.id ? q.work.shifts.concat([s3]).sort() : [s3]; pickShift = null; if (panelAct({ k: 'assign', pid: q.id, room: info.id, shifts: sh2 })) emit('assign', { id: info.id, pid: q.id, shift: s3 }); })); });
        pr.appendChild(pbtn('rpPickCancel', L.pickWorker.cancel, function () { pickShift = null; renderPanel(true); })); elView.appendChild(pr); }
      back(); return;
    }
    if (rpTab === 'schedule') { renderSchedule(info); back(); return; }
    if (rpTab === 'research' && rs) {
      var R = L.research, box = document.createElement('div'); box.className = 'resCard'; box.id = 'rpResearchCard';
      var t1 = document.createElement('b'); t1.textContent = R.title; box.appendChild(t1); var t2 = document.createElement('div'); t2.textContent = R.blurb; box.appendChild(t2);
      var t3 = document.createElement('div'); t3.id = 'rpResStatus'; t3.textContent = rs.done ? R.done : rs.running ? PD.fill(R.running, { p: rs.pct }) : PD.fill(R.cost, { n: rs.cost, d: rs.days }); box.appendChild(t3);
      var t4 = document.createElement('div'); t4.textContent = PD.fill(R.slots, { n: rs.slots }); box.appendChild(t4); elView.appendChild(box);
      var why = rs.done || rs.running ? null : rs.pop < rs.need ? PD.fill(R.need25, { n: rs.need }) : !rs.hasEng ? R.needEng : rs.slots < 1 ? R.slots.replace('{n}', '0') : rs.materials < rs.cost ? R.short : null;
      if (!rs.done && !rs.running) elView.appendChild(pbtn('rpResearch', R.start, function () { panelAct({ k: 'research', kind: 'roomUpgrade' }); }, !!why));
      if (why) { var t5 = document.createElement('div'); t5.id = 'rpResWhy'; t5.textContent = why; elView.appendChild(t5); }
      back(); return;
    }
    if (rpTab === 'building') {
      elView.appendChild(pbtn('rpBuildRoom', L.roomBuild.room, function () { buildFromRoom('room'); }));
      elView.appendChild(pbtn('rpStairs', L.roomBuild.stairs, function () { buildFromRoom('stairs'); }));
      if (info.upgradeUnlocked && info.upgradeOffer) { var uc = info.upgradeOffer.cost; elView.appendChild(pbtn('rpUpgrade', info.busy ? L.panel.upgradeBusy : PD.fill(info.type === 'command center' ? L.upgrade.lockUp : L.upgrade.cost, { n: uc }), function () { panelAct({ k: 'upgrade', room: info.id }); }, !info.canUpgrade)); }
      elView.appendChild(pbtn('rpShutOff', info.off ? L.panel.turnOn : L.panel.shutOff, function () { panelAct({ k: 'shutoff', room: info.id, off: !info.off }); }));
      elView.appendChild(pbtn('rpDestroy', destroyArmed ? L.panel.destroySure : L.panel.destroy, function () {
        if (!destroyArmed) { destroyArmed = true; renderPanel(true); return; }
        destroyArmed = false; var ok = doAct({ k: 'destroy', room: info.id }); if (ok) { closeRoomPanel(); flyBack(); } else renderPanel(true);
      }));
      back(); return;
    }
  }
  function renderSchedule(info) {
    var elSC = elView;
    info.shifts.forEach(function (sh, si) {
      var row = document.createElement('div'); row.className = 'shiftRow'; row.dataset.shift = si; if (sh.now) row.classList.add('now');
      var h = document.createElement('b'); h.textContent = PD.fill(L.panel.shift, { n: sh.n }) + (sh.now ? ' (' + L.panel.shiftNow + ')' : '') + ': '; row.appendChild(h);
      if (!sh.people.length) { var e = document.createElement('span'); e.textContent = L.panel.nobody; row.appendChild(e); }
      if (sh.open) { var os = document.createElement('span'); os.className = 'openSlot'; os.dataset.slot = si; os.textContent = ' ' + (sh.open.name ? PD.fill(L.panel.openSlot, { name: sh.open.name }) : L.panel.openSlotDone); row.appendChild(os); }
      sh.people.forEach(function (pp) { var sp = document.createElement('span'); sp.className = 'who'; sp.textContent = PD.personLine(pp, L.panel) + ' '; row.appendChild(sp);
        row.appendChild(pbtn('rpRem' + pp.id + '_' + si, L.panel.remove, function () { var left = pp.shifts.filter(function (x) { return x !== si; }); panelAct(left.length ? { k: 'assign', pid: pp.id, room: info.id, shifts: left } : { k: 'unassign', pid: pp.id }); })); });

      row.appendChild(pbtn('rpAddShift' + si, L.panel.add, function () { pickShift = pickShift === si ? null : si; renderPanel(true); var pk = document.getElementById('rpPickShift' + si); if (pk && pk.scrollIntoView) pk.scrollIntoView({ block: 'start' }); emit('pickWorker', { id: info.id, shift: si, open: pickShift === si }); }, !(sh.people.length < sh.cap && workerChoices(info.id, si).length)));
      elSC.appendChild(row);
      if (pickShift === si) {
        var pr = document.createElement('div'); pr.className = 'pickRow'; pr.id = 'rpPickShift' + si; var ph = document.createElement('b'); ph.textContent = PD.fill(L.pickWorker.title, { n: sh.n }); pr.appendChild(ph);
        var ch = workerChoices(info.id, si); if (!ch.length) { var no = document.createElement('span'); no.textContent = L.pickWorker.none; pr.appendChild(no); }
        ch.forEach(function (q) {
          pr.appendChild(pbtn('rpPick' + q.id + '_' + si, PD.personLine({ id: q.id, name: q.name || null, tired: q.tired, passedOut: !!q.passedOut }, L.panel), function () {
            var sh2 = q.work && q.work.room === info.id ? q.work.shifts.concat([si]).sort() : [si]; pickShift = null;
            if (panelAct({ k: 'assign', pid: q.id, room: info.id, shifts: sh2 })) emit('assign', { id: info.id, pid: q.id, shift: si });
          }));
        });
        pr.appendChild(pbtn('rpPickCancel', L.pickWorker.cancel, function () { pickShift = null; renderPanel(true); }));
        elSC.appendChild(pr);
      }
    });
  }

  function topBarBottom() { var t = document.getElementById('top'); return t ? Math.ceil(t.getBoundingClientRect().bottom) : 0; }
  function panelMaxCss() { var H = window.innerHeight; return Math.floor(H * (H <= 520 ? 0.32 : 0.38)); }
  function setTopVar() { var tb = topBarBottom(), de = document.documentElement.style; de.setProperty('--top-b', tb + 'px'); de.setProperty('--panel-max', panelMaxCss() + 'px'); return tb; }
  function freeBelowPanel() { var c = canvas.getBoundingClientRect(), hC = c.height || (view.h / view.dpr); return { hC: hC, pb: topBarBottom() + 4 + panelMaxCss() + 4 - c.top }; }
  function roomSpotFrac() { var q = freeBelowPanel(); if (!q.hC) return DT.v('camera.roomViewFrac'); var rh = G.floorPx * ZOOMS[roomZoom()] / view.dpr;   return Math.min(0.97, Math.max(DT.v('camera.roomViewFrac'), (q.pb + rh / 2) / q.hC)); }
  window.addEventListener('resize', setTopVar);

  function tutReserve() { var s = window.DWStart; if (!s || s.state() !== 'tutorial') return 0; var b = document.getElementById('tutBox'); return b ? Math.ceil(b.getBoundingClientRect().height) + 16 : 0; }
  function placePanel() {
    if (!rpRoom || !elRP.classList.contains('open')) return;
    var top = setTopVar() + 4; elRP.style.setProperty('--rp-h', Math.max(panelMaxCss(), window.innerHeight - top - 28 - safeBottomPx() - tutReserve()) + 'px');
    elRP.style.top = top + 'px'; elRP.style.setProperty('--rp-top', top + 'px'); elRP.classList.add('placed');
  }
  var sbProbe = null;
  function safeBottomPx() { if (!sbProbe) { sbProbe = document.createElement('div'); sbProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none'; document.body.appendChild(sbProbe); } return sbProbe.offsetHeight; }
  function openRoomPanel(r, via) { if (r && r.type === 'barracks') { closeRoomPanel(); openLoadout(r, via); return; } pickShift = null; destroyArmed = false; rpTab = null; rpRoom = r; document.getElementById('rpMsg').textContent = ''; fillRoomPanel(); renderPanel(true); elRP.classList.add('open'); placePanel(); emit('roomInfo', { id: r.id, type: r.type, via: via }); }
  function closeRoomPanel() { rpRoom = null; rpTab = null; destroyArmed = false; closeCard(); closeMissionCard(); elRP.dataset.pk = ''; elRP.classList.remove('placed'); elRP.style.top = ''; if (elRP) elRP.classList.remove('open', 'cc'); emit('roomClose'); }
  document.getElementById('rpClose').onclick = function () { closeRoomPanel(); flyBack(); };

  function buildFromRoom(m) { if (inputBlocked()) return; closeRoomPanel(); flyBack(); setMode(m); }

  var elOF = document.getElementById('cellOffer'), offerAt = null;
  function offerFor(f, x) {
    var o = []; if (roomAt(f, x)) return o;
    if (base.canDig(f, x)) o.push('dig');
    var busy = base.jobs.some(function (j) { return j.f === f && x >= j.x && x < j.x + j.w; });
    if (base.needsClear(f, x) && !busy) o.push('clear');
    if (base.canPlaceRoom(f, x, NEW_W) && base.footprintClear(f, x, NEW_W)) o.push('room');
    if (f > 0 && base.cell(f, x).t === 'open' && !base.needsClear(f, x) &&     !base.jobs.some(function (j) { return j.f === f && x >= j.x && x < j.x + j.w; })) o.push('stairs');
    return o;
  }
  function openOffer(f, x) {
    var kinds = offerFor(f, x); if (!kinds.length) { closeOffer(); return false; }
    setTopVar(); offerAt = { f: f, x: x, kinds: kinds }; elOF.innerHTML = '';
    var h = document.createElement('b'); h.textContent = L.offer.title; elOF.appendChild(h);
    kinds.forEach(function (k) {
      var b = document.createElement('button'); b.id = 'of' + k.charAt(0).toUpperCase() + k.slice(1); b.dataset.kind = k; b.textContent = L.offer[k]; b.onclick = function () { offerDo(k); };
      if (k === 'clear') { var cc = base.canClear(f, x), si = base.starterAt(f, x); b.textContent = si == null ? L.offer.clearFree : cc.ok ? PD.fill(L.offer.cleanStarter, { gain: cc.gain, days: base.cleanupDays() }) : PD.fill(L.offer.cleaning, { days: base.starterDaysLeft(si) }); b.disabled = !cc.ok; b.dataset.starter = si == null ? '' : si; }
      elOF.appendChild(b);
    });
    var c = document.createElement('button'); c.id = 'ofClose'; c.textContent = L.room.close; c.onclick = function () { closeOffer(); draw(); }; elOF.appendChild(c);
    elOF.classList.add('open'); emit('offer', { f: f, x: x, kinds: kinds.slice() }); return true;
  }
  function closeOffer() { offerAt = null; if (elOF) elOF.classList.remove('open'); }
  function offerDo(k) {
    if (!offerAt || inputBlocked()) return null; var at = offerAt; closeOffer();
    if (k === 'room') { openPicker(at.f, at.x); return true; }
    var a = { k: k, f: at.f, x: at.x }, res = doAct(a); if (!res) { a.why = base.lastWhy || null; emit('bad', a); refused(a); } draw(); return res;
  }

  var elPK = document.getElementById('roomPicker'), pickerAt = null;
  function openPicker(f, x) {
    setTopVar(); pickerAt = { f: f, x: x }; elPK.innerHTML = '';
    var h = document.createElement('b'); h.textContent = L.picker.title; elPK.appendChild(h);
    var open = base.openTypes(ROOM_TYPES);
    open.forEach(function (t) {
      var b = document.createElement('button'), cost = base.roomCost ? base.roomCost(t) : null; b.textContent = t.charAt(0).toUpperCase() + t.slice(1); b.dataset.type = t;
      if (cost != null) { b.textContent = PD.fill(L.picker.cost, { room: b.textContent, n: cost }); b.dataset.cost = cost; }
      b.onclick = function () { pickRoom(t); }; elPK.appendChild(b);
    });
    if (!open.length) { var no = document.createElement('span'); no.id = 'pkNone'; no.textContent = L.picker.none; elPK.appendChild(no); }
    var c = document.createElement('button'); c.id = 'pkCancel'; c.textContent = L.picker.cancel; c.onclick = function () { closePicker(); draw(); }; elPK.appendChild(c);
    elPK.classList.add('open'); emit('picker', { f: f, x: x, types: open.slice() });
  }
  function closePicker() { pickerAt = null; elPK.classList.remove('open'); confirmer.reset(); }
  function pickRoom(t) {
    if (!pickerAt) return null; var a = { k: 'room', f: pickerAt.f, x: pickerAt.x, type: t }; closePicker();
    var res = doAct(a); if (!res) { a.why = base.lastWhy || null; emit('bad', a); refused(a); }
    else if (base.lastBuilder) showBuildMsg(PD.fill(L.build.started, { name: base.lastBuilder.name, room: t.charAt(0).toUpperCase() + t.slice(1) }));
    draw(); return res;
  }

  var fly = null, flyHome = null, FLY_MS = DT.v('camera.flyMs');
  function roomCenter(r) { return { x: (r.x + r.w / 2) * G.cellPx, y: G.skyPx + r.f * G.floorPx + G.floorPx / 2 }; }
  function viewCenter() { var z = zf() * flyK; return { x: cam.x + view.w / z / 2, y: cam.y + view.h / z * roomSpotFrac() }; }
  function camFor(c, zi, k) { var z = ZOOMS[zi] * (k || 1); return { x: Math.round(c.x - view.w / z / 2), y: Math.max(-Math.round(view.h / z / 2), Math.round(c.y - view.h / z * roomSpotFrac())) }; }
  function setZI(zi) { if (zi === zoomI) return; if (LK.async) { if (prevZi != null && prevZi !== zoomI) caches[prevZi].clear(); prevZi = zoomI; } zoomI = zi; emit('zoom', zoomI); }
  function startFly(toC, toZi, done) {
    var fromC = viewCenter();
    fly = { t0: null, from: fromC, to: toC, z0: zoomI, z1: toZi, done: done };
    if (selftest) { while (fly) flyStep((fly.t0 || 0) + FLY_MS + 1); }
  }
  function flyStep(t) {
    if (!fly) return; if (fly.t0 == null) fly.t0 = t;
    var p = Math.min(1, (t - fly.t0) / FLY_MS), e = CAM.ease(p);

    var Z0 = ZOOMS[fly.z0], Z1 = ZOOMS[fly.z1], src = Math.min(fly.z0, fly.z1);
    if (p >= 1 || fly.z0 === fly.z1) { setZI(p >= 1 ? fly.z1 : fly.z0); flyK = 1; } else { setZI(src); flyK = (Z0 + (Z1 - Z0) * e) / ZOOMS[src]; }
    var c = { x: fly.from.x + (fly.to.x - fly.from.x) * e, y: fly.from.y + (fly.to.y - fly.from.y) * e }, k = camFor(c, zoomI, flyK); cam.x = k.x; cam.y = k.y;
    if (p >= 1) { var d = fly.done; fly = null; flyK = 1; if (d) d(); }
  }

  function roomZoom() { var best = 1, fr = DT.v('camera.roomFloorFrac'), q = freeBelowPanel(), free = q.hC && q.hC > q.pb ? (q.hC - q.pb) * view.dpr : view.h; ZOOMS.forEach(function (z, i) { if (i >= 1 && G.floorPx * z <= Math.min(view.h * fr, free * 1.2)) best = i; }); return best; }
  function flyToRoom(r, done) {
    if (!flyHome) flyHome = { c: viewCenter(), zi: zoomI };
    focusRoom = r; startFly(roomCenter(r), roomZoom(), done);
  }

  function focusRoomNow(r) { if (!flyHome) flyHome = { c: viewCenter(), zi: zoomI }; fly = null; flyK = 1; focusRoom = r; setZI(roomZoom()); var k = camFor(roomCenter(r), zoomI); cam.x = k.x; cam.y = k.y; }
  function unfocusNow() { closeupDown(); var h = flyHome; flyHome = null; focusRoom = null; fly = null; flyK = 1; if (window.DWRoomArtR4) DWRoomArtR4.focus = null; if (h) { setZI(h.zi); var k = camFor(h.c, zoomI); cam.x = k.x; cam.y = k.y; } caches[ZOOMS.length - 1].clear(); }
  function flyBack() { closeupDown(); if (!flyHome) { focusRoom = null; return; } var h = flyHome; flyHome = null; focusRoom = null; if (window.DWRoomArtR4) DWRoomArtR4.focus = null; startFly(h.c, h.zi, function () { caches[ZOOMS.length - 1].clear(); emit('flyBack', zoomI); }); }

  function barracks() { for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].type === 'barracks') return base.rooms[i]; return null; }
  function $id(i) { return document.getElementById(i); }
  function el(tag, cls, txt, id) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (id) e.id = id; return e; }

  var elLO = $id('loadoutPanel'), loRoom = null, loPick = null, loMission = null, loSel = null, slotAnim = {}, loRaf = 0, LA = window.DWLoadoutAnim;
  if (LA) LA.preload();
  function loadoutOpen() { return !!(elLO && elLO.classList.contains('open')); }
  function openLoadout(r, via, mission) { setTopVar(); loRoom = r; loMission = mission || null; loPick = null; gearSlot = null; stripWanted = via === 'tap' || via === 'long-press' || via === 'strip'; elLO.classList.toggle('strip', stripMode()); elLO.classList.remove('gear'); elLO.classList.add('open'); closeCard(); fillLoadout(); emit('loadout', { id: r ? r.id : null, via: via || null }); startLoop(); }
  function closeLoadout() { if (!elLO) return; elLO.classList.remove('open', 'strip', 'gear'); gearSlot = null; stripWanted = false; loRoom = null; loMission = null; loPick = null; closeCard(); stopLoop(); emit('loadoutClose'); }
  function startLoop() { if (loRaf) return; (function tick() { if (!loadoutOpen()) { loRaf = 0; return; } paintSlots(); loRaf = requestAnimationFrame(tick); })(); }
  function stopLoop() { if (loRaf) cancelAnimationFrame(loRaf); loRaf = 0; }
  function animScale() { var avail = Math.max(0, window.innerHeight - (elLO.getBoundingClientRect().top || 0) - 190) * view.dpr; return Math.max(1, Math.min(2, Math.floor(avail / (LA ? LA.H : 196)))); }
  function slotMs(slot, pid) { var now = performance.now(), a = slotAnim[slot]; if (!a || a.pid !== pid) { a = slotAnim[slot] = { pid: pid, t0: now - (LA ? LA.total() : 0) - 1 }; } return now - a.t0; }
  function paintSlots() { if (!LA) return; var k0 = stripMode() ? 1 : animScale(); elLO.querySelectorAll('canvas.loAnim').forEach(function (cv) { var k = cv.dataset.k ? +cv.dataset.k : k0, s = +cv.dataset.slot, pid = base.squad[s]; if (pid == null) return; var f = LA.paint(cv, slotMs(s, pid), k); cv.dataset.anim = f.anim; cv.dataset.frame = f.i; }); }
  function storeName() { return base.weaponStore() === 'lockup' ? L.loadout.lockup : L.loadout.barracks; }
  function missionPowerText() { var w = loMission && base.squadIds().length ? base.missionWarning(loMission) : null; return w ? w.text : ''; }
  function fillLoadout(msg) {
    if (!elLO) return; if (stripMode()) { fillStrip(msg); return; } elLO.innerHTML = '';
    var head = el('div', null, null, 'loHead'); head.appendChild(el('b', null, L.loadout.title, 'loTitle'));
    head.appendChild(el('span', null, stockText(), 'loStock'));
    if (loMission) { var sb = el('button', null, L.loadout.send, 'loSend'); sb.disabled = !base.squadIds().length; sb.onclick = function () { if (inputBlocked()) return; sendSquadNow(); }; head.appendChild(sb); }
    var cl = el('button', null, L.loadout.close, 'loClose'); cl.onclick = function () { var fromB = !!(loRoom && loRoom.type === 'barracks'); closeLoadout(); if (fromB) flyBack(); }; head.appendChild(cl); elLO.appendChild(head);
    var body = el('div', null, null, 'loBody'); elLO.appendChild(body);
    if (loPick !== null) {
      var pk = el('div', 'loPick', null, 'loPicker'); pk.appendChild(el('b', null, PD.fill(L.loadout.pickTitle, { n: loPick + 1 })));
      var free = base.squadFree(); if (!free.length) pk.appendChild(el('span', null, L.loadout.pickNone));
      free.forEach(function (id) { var q = base._who(id), b = el('button', null, PD.personLine({ id: id, name: q.name || null, tired: q.tired, passedOut: !!q.passedOut }, L.panel), 'loPick' + id); b.dataset.pid = id;
        b.onclick = function () { if (inputBlocked()) return; var slot = loPick; if (doAct({ k: 'squadAssign', slot: slot, pid: id })) { slotAnim[slot] = { pid: id, t0: performance.now() }; loPick = null; fillLoadout(); emit('squadAssign', { slot: slot, pid: id }); } else fillLoadout(base.lastWhy); }; pk.appendChild(b); });
      var cn = el('button', null, L.loadout.cancel, 'loPickCancel'); cn.onclick = function () { loPick = null; fillLoadout(); }; pk.appendChild(cn); body.appendChild(pk);
      body.appendChild(el('div', null, msg || missionPowerText(), 'loMsg')); return;
    }
    var row = el('div', null, null, 'loSlots'), k = animScale(); body.appendChild(row);
    base.squad.forEach(function (pid, s) {
      var col = el('div', 'loSlot', null, 'loSlot' + s); col.dataset.slot = s; col.dataset.filled = pid == null ? '0' : '1'; col.appendChild(el('b', null, PD.fill(L.loadout.slot, { n: s + 1 })));
      var stage = el('div', 'loStage'); stage.style.height = ((LA ? LA.H : 196) * k / view.dpr) + 'px';
      if (pid == null) stage.appendChild(el('span', 'loEmpty', L.loadout.emptySlot));
      else { var cv = el('canvas', 'loAnim'); cv.dataset.slot = s; cv.style.width = ((LA ? LA.W : 157) * k / view.dpr) + 'px'; cv.style.height = ((LA ? LA.H : 196) * k / view.dpr) + 'px'; cv.style.imageRendering = 'pixelated'; stage.appendChild(cv); }
      col.appendChild(stage);
      var q = pid == null ? null : base._who(pid); col.appendChild(el('div', 'loName', q ? (q.name || '#' + q.id) + ' ' + kitLine(base.kitOf(pid)) : ''));
      var btns = el('div', 'loBtns');
      var ab = el('button', null, pid == null ? L.loadout.assign : L.loadout.unassign, 'loAssign' + s); ab.onclick = function () { if (inputBlocked()) return; if (pid == null) { loPick = s; fillLoadout(); } else { doAct({ k: 'squadRemove', slot: s }); delete slotAnim[s]; fillLoadout(); emit('squadRemove', { slot: s, pid: pid }); } }; btns.appendChild(ab);
      var lb = el('button', null, L.loadout.loadoutBtn, 'loLoadout' + s); lb.disabled = pid == null; lb.onclick = function () { if (inputBlocked() || pid == null) return; openCard(pid, s); }; btns.appendChild(lb);
      col.appendChild(btns); row.appendChild(col);
    });
    body.appendChild(el('div', null, msg || missionPowerText(), 'loMsg')); paintSlots();
  }

  var gearSlot = null;
  function stripMode() { return !!(loRoom && loRoom.type === 'barracks' && !loMission && stripWanted); }
  var stripWanted = false;
  function barsLift() { var top = window.innerHeight; [warnBar, buildMsg].forEach(function (e) { if (e && e.classList.contains('open')) { var r = e.getBoundingClientRect(); if (r.height > 0) top = Math.min(top, r.top); } }); var v = top < window.innerHeight ? Math.round(window.innerHeight - top) : 0, de = document.documentElement.style; if (de.getPropertyValue('--bars') !== v + 'px') de.setProperty('--bars', v + 'px'); }
  function stripSlotsFilled() { return base.squad.filter(function (p) { return p != null; }).length; }
  function fillStrip(msg) {
    elLO.innerHTML = ''; elLO.classList.toggle('gear', gearSlot !== null && base.squad[gearSlot] != null); if (gearSlot !== null && base.squad[gearSlot] == null) gearSlot = null;
    if (gearSlot !== null) { fillGear(msg); return; }
    var head = el('div', null, null, 'loHead'); head.appendChild(el('span', null, stockText() + ' | ' + PD.fill(L.loadout.squadCount, { n: stripSlotsFilled(), m: base.squad.length }), 'loStock')); elLO.appendChild(head);
    var body = el('div', null, null, 'loBody'); elLO.appendChild(body);
    if (loPick !== null) {
      var pk = el('div', 'loPick', null, 'loPicker'); pk.appendChild(el('b', null, PD.fill(L.loadout.pickTitle, { n: loPick + 1 })));
      var free = base.squadFree(); if (!free.length) pk.appendChild(el('span', null, L.loadout.pickNone)); body.appendChild(pk);
      var pr = el('div', 'loGearRow', null, 'loPickRow'); free.forEach(function (id) { var q = base._who(id), b = el('button', null, PD.personLine({ id: id, name: q.name || null, tired: q.tired, passedOut: !!q.passedOut }, L.panel), 'loPick' + id); b.dataset.pid = id;
        b.onclick = function () { if (inputBlocked()) return; var slot = loPick; if (doAct({ k: 'squadAssign', slot: slot, pid: id })) { slotAnim[slot] = { pid: id, t0: performance.now() }; loPick = null; fillLoadout(); emit('squadAssign', { slot: slot, pid: id }); } else fillLoadout(base.lastWhy); }; pr.appendChild(b); });
      var cn = el('button', null, L.loadout.cancel, 'loPickCancel'); cn.onclick = function () { loPick = null; fillLoadout(); }; pr.appendChild(cn); body.appendChild(pr);
      body.appendChild(el('div', null, msg || missionPowerText(), 'loMsg')); return;
    }
    var row = el('div', null, null, 'loSlots'); body.appendChild(row);
    base.squad.forEach(function (pid, s) {
      var col = el('div', 'loSlot', null, 'loSlot' + s); col.dataset.slot = s; col.dataset.filled = pid == null ? '0' : '1';
      var line = el('div', 'loLine'); line.appendChild(el('b', null, PD.fill(L.loadout.slot, { n: s + 1 }))); line.appendChild(el('span', null, pid == null ? L.loadout.emptySlot : L.loadout.member, 'loCount' + s)); col.appendChild(line);
      var btns = el('div', 'loBtns');
      var ab = el('button', null, pid == null ? L.loadout.assign : L.loadout.unassign, 'loAssign' + s); ab.onclick = function () { if (inputBlocked()) return; if (pid == null) { loPick = s; fillLoadout(); } else { doAct({ k: 'squadRemove', slot: s }); delete slotAnim[s]; fillLoadout(); emit('squadRemove', { slot: s, pid: pid }); } }; btns.appendChild(ab);
      var lb = el('button', null, L.loadout.loadoutBtn, 'loLoadout' + s); lb.disabled = pid == null; lb.onclick = function () { if (inputBlocked() || pid == null) return; openCard(pid, s); }; btns.appendChild(lb);
      col.appendChild(btns); row.appendChild(col);
    });
    var cl = el('button', null, L.loadout.close, 'loClose'); cl.onclick = function () { closeLoadout(); flyBack(); }; row.appendChild(cl);
    body.appendChild(el('div', null, msg || missionPowerText(), 'loMsg')); stripPaint();
  }
  function gearScale() { var avail = Math.max(0, window.innerHeight - topBarBottom() - 70) * view.dpr; return Math.max(1, Math.min(2, Math.floor(avail / (LA ? LA.H : 196)))); }
  function fillGear(msg) {
    var s = gearSlot, pid = base.squad[s], p = base._who(pid), k = base.kitOf(pid), gk = gearScale();
    var wrap = el('div', 'loGear', null, 'loGear'); elLO.appendChild(wrap);
    var stage = el('div', 'loGearStage'); var cv = el('canvas', 'loAnim'); cv.dataset.slot = s; cv.dataset.k = gk; cv.style.width = ((LA ? LA.W : 157) * gk / view.dpr) + 'px'; cv.style.height = ((LA ? LA.H : 196) * gk / view.dpr) + 'px'; cv.style.imageRendering = 'pixelated'; stage.appendChild(cv); wrap.appendChild(stage);
    var side = el('div', 'loGearSide'); wrap.appendChild(side);
    side.appendChild(el('div', 'loGearName', PD.fill(L.loadout.slot, { n: s + 1 }) + ': ' + (p.name || '#' + p.id) + ' ' + kitLine(k), 'icName'));
    side.appendChild(el('div', 'loGearName', stockText(), 'loStock'));
    var gear = el('div', 'loGearRow', null, 'icGear'); side.appendChild(gear);
    function tog(id, label, on, none, slotName, item) { var b = el('button', null, label + (on ? ' (' + L.loadout.take + ')' : none ? ': ' + L.loadout.none : ''), id); b.classList.toggle('on', !!on); b.disabled = !on && none; b.onclick = function () { if (inputBlocked()) return; var ok = doAct({ k: 'kit', pid: pid, slot: slotName, item: on ? null : item }); fillLoadout(ok ? '' : base.lastWhy); }; gear.appendChild(b); }
    tog('loRifle', L.loadout.rifle, k.rifle, base.stockFree('rifle') < 1, 'rifle', 'rifle');
    ['handgun', 'baton'].forEach(function (it) { tog('lo' + it.charAt(0).toUpperCase() + it.slice(1), L.loadout[it], k.sidearm === it, base.stockFree(it) < 1, 'sidearm', it); });
    ['scrap', 'plate'].forEach(function (it) { tog('lo' + it.charAt(0).toUpperCase() + it.slice(1), L.loadout[it], k.armor === it, base.stockFree(it) < 1, 'armor', it); });
    var nr = el('div', 'loGearRow'); side.appendChild(nr);
    var nm = el('input', 'icInput', null, 'icNameInput'); nm.type = 'text'; nm.maxLength = DT.v('name.maxLen'); nm.value = p.name || ''; nm.setAttribute('aria-label', L.loadout.nameLabel); nr.appendChild(nm);
    var sv = el('button', null, L.loadout.save, 'icSave'); sv.onclick = function () { if (inputBlocked()) return; var ok = doAct({ k: 'rename', pid: pid, name: nm.value }); fillLoadout(ok ? L.loadout.saved : base.lastWhy); }; nr.appendChild(sv);
    var ar = el('div', 'loGearRow'); side.appendChild(ar);
    var rm = el('button', null, L.loadout.remove, 'icRemove'); rm.onclick = function () { if (inputBlocked()) return; doAct({ k: 'squadRemove', slot: s }); delete slotAnim[s]; gearSlot = null; fillLoadout(); emit('squadRemove', { slot: s, pid: pid }); }; ar.appendChild(rm);
    var bk = el('button', null, L.loadout.gearBack, 'icClose'); bk.onclick = function () { gearSlot = null; fillLoadout(); }; ar.appendChild(bk);
    if (msg) side.appendChild(el('div', 'loGearName', msg, 'icMsg'));
    stripPaint();
  }
  function stripPaint() { paintSlots(); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function stockText() { return storeName() + ': ' + [plural(base.stockFree('rifle'), 'rifle', 'rifles'), plural(base.stockFree('handgun'), 'handgun', 'handguns'), plural(base.stockFree('baton'), 'baton', 'batons'), base.stockFree('scrap') + ' scrap', base.stockFree('plate') + ' plate'].join(', ') + ' free'; }
  function kitLine(k) { var a = []; if (k.rifle) a.push(L.loadout.rifle); if (k.sidearm) a.push(L.loadout[k.sidearm]); if (k.armor) a.push(L.loadout[k.armor]); return a.length ? '(' + a.join(' + ') + ')' : ''; }
  function sendSquadNow() {
    if (!loMission) return; var type = loMission, ok = doAct({ k: 'sendSquad', type: type });
    if (ok) { closeLoadout(); closeMissionCard(); emit('missionSent', { type: type }); } else fillLoadout(base.lastWhy === 'plant offline on this shift' ? L.mission.gate : base.lastWhy);
  }

  var elCard = $id('idCard'), cardPid = null, cardSlot = null;
  function closeCard() { if (!elCard) return; if (elLO) elLO.style.visibility = ''; elCard.classList.remove('open'); elCard.textContent = ''; cardPid = null; cardSlot = null; }
  function faceIndex(pid) { var ids = base.world.people.map(function (q) { return q.id; }); return Math.max(0, ids.indexOf(pid)); }
  function openCard(pid, slot) { if (slot != null && stripMode()) { gearSlot = slot; fillLoadout(); emit('card', { pid: pid, edit: true, gear: true }); return; } cardPid = pid; cardSlot = slot == null ? null : slot; setTopVar(); if (cardSlot !== null && elLO) elLO.style.visibility = 'hidden'; fillCard(); elCard.classList.add('open'); emit('card', { pid: pid, edit: slot != null }); }
  function fillCard(msg) {
    var p = base._who(cardPid), C = window.DWCard; if (!p || !C) { closeCard(); return; } var d = C.card(base.world, p, { index: faceIndex(p.id) }), T = L.card; elCard.textContent = '';
    var wrap = el('div', 'icWrap'); elCard.appendChild(wrap);
    var left = el('div', 'icLeft'); wrap.appendChild(left);
    if (!d.dead) left.appendChild(el('div', 'icMood', d.line, 'icMood')).dataset.moodId = d.moodId;
    var card = el('div', 'icCard', null, 'icCardBox'); card.dataset.pid = p.id; left.appendChild(card);
    card.appendChild(el('div', 'icBand', d.dead ? T.title + ' - ' + T.dead : T.title, d.dead ? 'icDead' : null));
    var inner = el('div', 'icInner'); card.appendChild(inner);
    var ph = el('div', 'icPhoto'); var cv = el('canvas', null, null, 'icFace'); cv.style.imageRendering = 'pixelated';
    var cellPx = Math.max(1, Math.floor(76 * view.dpr / window.DWCardFace.GW)); window.DWCardFace.draw(cv, d.face.variant, p.id, cellPx); cv.style.width = (cv.width / view.dpr) + 'px'; cv.style.height = (cv.height / view.dpr) + 'px'; ph.appendChild(cv); inner.appendChild(ph);
    var st = el('div', 'icStats', null, 'icStats');
    function statRow(k, v, id) { var r = el('div', 'icRow'); r.id = id; r.appendChild(el('span', 'icK', k)); r.appendChild(el('span', 'icV', v)); st.appendChild(r); }
    statRow(T.intel, d.intelligence + '', 'icIntel'); statRow(T.health, d.dead ? T.deadHealth : d.health + '/' + d.healthMax, 'icHealth'); if (d.hunger != null && !d.dead) statRow(T.hunger, d.hunger + '%', 'icHunger'); if (!d.dead) statRow(T.morale, T.levels[d.band] + ' (' + d.morale + '%)', 'icMorale'); statRow(T.age, d.age + '', 'icAge'); statRow(T.traits, d.traits.join(', '), 'icTraits');
    inner.appendChild(st);
    var foot = el('div', 'icFoot'); foot.appendChild(el('b', null, p.name || ('#' + p.id), 'icName')); foot.appendChild(el('span', null, T.from + ': ' + d.state, 'icState')); card.appendChild(foot);
    var right = el('div', 'icRight'); wrap.appendChild(right);
    if (cardSlot !== null) {
      var k = base.kitOf(p.id);
      var gear = el('div', 'icGear', null, 'icGear'), nameRow = el('div', 'icNameRow'), actRow = el('div', 'icActRow');
      right.appendChild(gear); right.appendChild(nameRow); right.appendChild(actRow);
      function tog(id, label, on, none, slotName, item) { var b = el('button', null, label + (on ? ' (' + L.loadout.take + ')' : none ? ': ' + L.loadout.none : ''), id); b.classList.toggle('on', !!on); b.disabled = !on && none; b.onclick = function () { if (inputBlocked()) return; var ok = doAct({ k: 'kit', pid: p.id, slot: slotName, item: on ? null : item }); fillCard(ok ? '' : base.lastWhy); fillLoadout(); }; gear.appendChild(b); }
      tog('loRifle', L.loadout.rifle, k.rifle, base.stockFree('rifle') < 1, 'rifle', 'rifle');
      ['handgun', 'baton'].forEach(function (it) { tog('lo' + it.charAt(0).toUpperCase() + it.slice(1), L.loadout[it], k.sidearm === it, base.stockFree(it) < 1, 'sidearm', it); });
      ['scrap', 'plate'].forEach(function (it) { tog('lo' + it.charAt(0).toUpperCase() + it.slice(1), L.loadout[it], k.armor === it, base.stockFree(it) < 1, 'armor', it); });
      var nm = el('input', 'icInput', null, 'icNameInput'); nm.type = 'text'; nm.maxLength = DT.v('name.maxLen'); nm.value = p.name || ''; nm.setAttribute('aria-label', L.loadout.nameLabel); nameRow.appendChild(nm);
      var sv = el('button', null, L.loadout.save, 'icSave'); sv.onclick = function () { if (inputBlocked()) return; var ok = doAct({ k: 'rename', pid: p.id, name: nm.value }); fillCard(ok ? L.loadout.saved : base.lastWhy); fillLoadout(); }; nameRow.appendChild(sv);
      var rm = el('button', null, L.loadout.remove, 'icRemove'); rm.onclick = function () { if (inputBlocked()) return; var s = cardSlot; doAct({ k: 'squadRemove', slot: s }); delete slotAnim[s]; closeCard(); fillLoadout(); emit('squadRemove', { slot: s, pid: p.id }); }; actRow.appendChild(rm);
      right.appendChild(el('div', 'icNote', L.loadout.armorNote, 'icArmorNote'));
      right.appendChild(el('div', 'icMsg', msg || '', 'icMsg'));
    } else if (msg) right.appendChild(el('div', 'icMsg', msg, 'icMsg'));
    var back = el('button', null, cardSlot !== null ? L.loadout.back : T.close, 'icClose'); back.onclick = function () { closeCard(); }; (typeof actRow !== 'undefined' && cardSlot !== null ? actRow : right).appendChild(back);
  }

  var elMC = $id('missionCard'), mcType = null;
  function closeMissionCard() { if (!elMC) return; elMC.classList.remove('open'); elMC.textContent = ''; mcType = null; }
  function openMissionCard(type) {
    mcType = type; setTopVar(); var o = base.world.missionOffers(), diff = o.byType[type], M = L.mission; elMC.textContent = '';
    var paper = el('div', 'mcPaper', null, 'mcPaper'); paper.dataset.type = type; paper.dataset.diff = diff; elMC.appendChild(paper);
    paper.appendChild(el('div', 'mcStamp', M.stamp));
    var tp = el('div', 'mcType', M.tabs[type].toUpperCase(), 'mcTypeText'); paper.appendChild(tp);
    paper.appendChild(el('div', 'mcLine', M.type + ': ' + M.tabs[type].toUpperCase())); paper.appendChild(el('div', 'mcLine', M.reward.toUpperCase() + ': ' + M.rewards[type].replace('{n} ', '').replace('(s)', 's').toUpperCase(), 'mcReward'));
    paper.appendChild(el('div', 'mcBrief', M.brief[type], 'mcBrief'));
    var btns = el('div', 'mcBtns'); var pb = el('button', null, M.pick, 'mcPick'); pb.onclick = function () { if (inputBlocked()) return; closeMissionCard(); openLoadout(null, 'mission', type); };     btns.appendChild(pb);
    var bk = el('button', null, M.back, 'mcBack'); bk.onclick = function () { closeMissionCard(); }; btns.appendChild(bk); paper.appendChild(btns);
    var mark = el('div', 'mcMark', null, 'mcMark'); mark.dataset.diff = diff; mark.setAttribute('role', 'img'); mark.setAttribute('aria-label', diff); paper.appendChild(mark);
    elMC.classList.add('open'); emit('missionCard', { type: type, diff: diff });
  }

  function cellAtCss(x, y) {
    var r = canvas.getBoundingClientRect(), z = zf();
    var wx = (x - r.left) * view.dpr / z + cam.x, wy = (y - r.top) * view.dpr / z + cam.y - G.skyPx;
    var f = Math.floor(wy / G.floorPx), cx = Math.floor(wx / G.cellPx);
    return f >= 0 ? { f: f, x: cx } : null;
  }

  var MINCSS = 48;
  function cellRectCss(f, x) { var r = canvas.getBoundingClientRect(), xy = worldToScreen(f, x), z = zf(); return { l: r.left + xy[0] / view.dpr, t: r.top + xy[1] / view.dpr, w: G.cellPx * z / view.dpr, h: G.floorPx * z / view.dpr }; }
  function widenedHit(f, x, px, py) { var q = cellRectCss(f, x), ex = Math.max(0, (MINCSS - q.w) / 2), ey = Math.max(0, (MINCSS - q.h) / 2); return px >= q.l - ex && px < q.l + q.w + ex && py >= q.t - ey && py < q.t + q.h + ey; }
  function cellAtCssWide(x, y, c, wantRoom) {
    if (!c) return c;
    if (!wantRoom) { var s = confirmer.sel; if (s && mode && s.mode === mode && (s.f !== c.f || s.x !== c.x) && s.f === c.f && Math.abs(s.x - c.x) === 1 && widenedHit(s.f, s.x, x, y)) return { f: s.f, x: s.x }; return c; }
    if (roomAt(c.f, c.x)) return c;
    var best = null; [-1, 1].forEach(function (d) { var rm = roomAt(c.f, c.x + d); if (rm && rm.w === 1 && widenedHit(c.f, c.x + d, x, y)) best = { f: c.f, x: c.x + d }; });
    return best || c;
  }
  function tapAtCss(x, y) {
    if (inputBlocked() || cuCovers() || fly || loadoutOpen()) return;
    if (pickerAt) { closePicker(); draw(); }
    if (elGM && elGM.classList.contains('open')) { setGameMenu(false); return; }
    var c = cellAtCss(x, y); if (!c) return;
    c = cellAtCssWide(x, y, c, !mode && !focusRoom);
    if (mode) {
      var res = confirmer.tapCell(mode, c.f, c.x);
      if (res.kind === 'confirm' && mode === 'room') { if (base.canPlaceRoom(c.f, c.x, NEW_W) && base.footprintClear(c.f, c.x, NEW_W)) openPicker(c.f, c.x); else { var ba = { k: 'room', f: c.f, x: c.x, why: base.canPlaceRoom(c.f, c.x, NEW_W) ? L.offer.needClear : null }; emit('bad', ba); refused(ba); } }
      else if (res.kind === 'confirm') { var a = { k: mode, f: c.f, x: c.x }; base.lastWhy = null; if (!doAct(a)) { a.why = base.lastWhy || (mode !== 'dig' && base.needsClear(c.f, c.x) ? L.offer.needClear : null); emit('bad', a); refused(a); } }
      else emit('highlight', res);
      draw(); return;
    }
    if (focusRoom) { var fr0 = roomAt(c.f, c.x); if (!fr0 || fr0.id !== focusRoom.id) { closeRoomPanel(); flyBack(); } return; }
    var rm = roomAt(c.f, c.x);
    if (!rm && base.cell(c.f, c.x).t === 'stairs') return;
    if (rm) { closeOffer(); var cst = closeupState(rm); if (window.DWCloseup && DWCloseup.has(rm.type)) DWCloseup.prefetch(rm.type, cst); flyToRoom(rm, function () { closeupUp(rm.type, cst); openRoomPanel(rm, 'tap'); }); }
    else { closeRoomPanel(); openOffer(c.f, c.x); }
  }
  function setZoom(i, cx, cy) {
    i = Math.max(1, Math.min(ZOOMS.length - 1, i)); if (i === zoomI) return;
    var r = canvas.getBoundingClientRect(), sx = ((cx == null ? r.left + r.width / 2 : cx) - r.left) * view.dpr, sy = ((cy == null ? r.top + r.height / 2 : cy) - r.top) * view.dpr;
    var zo = zf(), wx = sx / zo + cam.x, wy = sy / zo + cam.y;
    if (LK.async) { if (prevZi != null && prevZi !== zoomI) caches[prevZi].clear(); prevZi = zoomI; var oc = caches[zoomI]; Array.from(oc.pending.keys()).forEach(function (k) { oc.cancel(k); }); } zoomI = i; var zn = zf();
    cam.x = Math.round(wx - sx / zn); cam.y = Math.max(0, Math.round(wy - sy / zn));
    stopI = stopOfNative(zoomI); showZoomLabel(); emit('zoom', zoomI); draw();
  }
  var rec = new GZ.Recognizer({
    onTap: tapAtCss,
    onLongPress: function (x, y) { if (inputBlocked() || cuCovers()) return; var c = cellAtCss(x, y), rm = c && roomAt(c.f, c.x); if (rm) openRoomPanel(rm, 'long-press'); },
    onPan: function (dx, dy) { if (focusRoom || fly || cuCovers()) return; var z = zf(); cam.x = Math.round(cam.x - dx * view.dpr / z); cam.y = Math.max(0, Math.round(cam.y - dy * view.dpr / z)); }
  });

  function noPagePinch(e) { if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); }
  document.addEventListener('touchstart', noPagePinch, { passive: false }); document.addEventListener('touchmove', noPagePinch, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); });
  function pev(e) { return { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; }

  var GHOST_MS = 350, ghostUntil = 0, openAtDown = null;
  function openSet() { var m = {}; Array.prototype.forEach.call(document.querySelectorAll('.open'), function (el) { if (el.id) m[el.id] = true; }); return m; }
  function openedSince(before) { if (!before) return []; var now = openSet(); return Object.keys(now).filter(function (id) { return !before[id]; }); }
  document.addEventListener('click', function (e) {
    if (performance.now() >= ghostUntil || e.target === canvas) return;
    e.stopImmediatePropagation(); e.stopPropagation(); if (e.cancelable) e.preventDefault(); emit('ghostClick', { target: e.target && e.target.id || null });
  }, true);
  canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} openAtDown = openSet(); rec.down(pev(e)); });
  canvas.addEventListener('pointermove', function (e) { rec.move(pev(e)); });
  canvas.addEventListener('pointerup', function (e) { rec.up(pev(e)); var opened = openedSince(openAtDown); openAtDown = null; if (opened.length) { ghostUntil = performance.now() + GHOST_MS; emit('ghostGuard', { opened: opened }); } });
  canvas.addEventListener('pointercancel', function (e) { openAtDown = null; rec.cancel(pev(e)); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    var s = G.cellPx; if (e.key === 'ArrowLeft') cam.x -= s; if (e.key === 'ArrowRight') cam.x += s; if (e.key === 'ArrowUp') cam.y = Math.max(0, cam.y - s); if (e.key === 'ArrowDown') cam.y += s;
    if (e.key === 'Escape' && loadoutOpen()) { var fb = !!(loRoom && loRoom.type === 'barracks'); closeLoadout(); if (fb) flyBack(); return; }
    if (e.key === 'Escape' && focusRoom) { closeRoomPanel(); flyBack(); return; }
    if (e.key === 'Escape') setMenu(!base.menuOpen);
  });

  var last = null;

  document.addEventListener('visibilitychange', function () { last = null; });
  window.addEventListener('pageshow', function () { last = null; });

  var frameErrors = [];
  function frame(t) {
    try {
      if (last != null && !clockHeld()) base.update(t - last, SPEED);
      last = t; tickerFrame(t); flyStep(t); draw(); endFrame();
      if (gameActive && base.tick - lastSaveTick >= 100) saveGame();
      if (rpRoom) { fillRoomPanel(); renderPanel(false); placePanel(); }
    } catch (e) {
      var m = String(e && e.message || e); if (frameErrors.indexOf(m) < 0) { frameErrors.push(m); setTimeout(function () { throw e; }, 0); }
    } finally { if (!selftest) requestAnimationFrame(frame); }
  }

  var selftest = !!qs.get('selftest');
  resize(); requestAnimationFrame(function () { resize(); draw(); });
  var scene = qs.get('scene');

  if (scene === 'dig') { base.dig(1, base.stairsX + 5); base.dig(1, base.stairsX + 6); base.runTicks(base.ticksPerShift() / 8 * 7); base.runTicks(400); cam.y = G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (scene === 'menu') setMenu(true);
  if (scene === 'deep') { cam.y = 2 * G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (qs.get('camx')) cam.x = +qs.get('camx'); if (qs.get('camy')) cam.y = +qs.get('camy');

  window.DWApp = { get base() { return base; }, get ticker() { return ticker; }, cam: cam, view: view, get cache() { return cache; }, draw: draw, setMenu: setMenu, ctx: ctx, canvas: canvas, frame: frame,
    showLine: showLine, lineFits: lineFits, resize: resize, canvasLabelLines: canvasLabelLines, chunkOpts: chunkOpts, setBase: setBase, STICKER_AT: STICKER_AT, get stickerReady() { return !!sticker; },

    on: function (n, fn) { (listeners[n] = listeners[n] || []).push(fn); }, newGame: newGame, continueGame: continueGame, hasSave: function () { return !!loadSave(); }, oldSaveNotice: oldSaveNotice, SAVE_KEY: SAVE_KEY, OLD_SAVE_KEY: OLD_SAVE_KEY, doAct: doAct,
    saveGame: saveGame, get gameActive() { return gameActive; }, get acts() { return acts; }, get mode() { return mode; }, setMode: setMode, get zoomIndex() { return zoomI; }, ZOOMS: ZOOMS, setZoom: setZoom, STOPS: STOPS, get stopIndex() { return stopI; }, setStop: setStop, fitNative: fitNative, baseWorld: baseWorld,
    gestures: rec, confirmer: confirmer, get ovCache() { return ovCache; }, get closeCache() { return closeCache; }, caches: caches, chunkOptsZ: chunkOptsZ, get lastUnready() { return lastUnready; }, get maxUnreadyRun() { return maxUnreadyRun; }, resetUnready: function () { maxUnreadyRun = 0; unreadyRun = 0; },
    get lastPhases() { return lastPhases; },
    setBakeAsync: function (on) { var r = LK.setAsync(on); caches.forEach(function (c) { c.clear(); }); return r; }, get bakeAsync() { return LK.async; },
    allReady: function () { return lastUnready === 0 && !(lastPeople && lastPeople.spriteFallbacks) && !LK.spritesPending && !caches[zoomI].busy() && !(window.DWRoomArtR4 && (DWRoomArtR4.pending() || Array.from(caches[zoomI].loaded.values()).some(function (q) { return !!q.r4wait; }))); },
    r4View: function () { var z = zf(); return { z: z, cam: { x: cam.x, y: cam.y }, G: { cellPx: G.cellPx, floorPx: G.floorPx, skyPx: G.skyPx } }; },   textureBytesAll: textureBytesAll, textureBytesZ: textureBytesZ, get memPeakZ() { return memPeakZ.slice(); }, get lastPeople() { return lastPeople; },
    loadDemo: loadDemo, get demo() { return demo; }, get focusRoom() { return focusRoom; }, get flyK() { return flyK; }, frameErrors: frameErrors, openRoomPanel: function (r) { openRoomPanel(r, 'test'); }, get rpRoom() { return rpRoom; }, focusRoomNow: focusRoomNow, unfocusNow: unfocusNow, PUBLIC: PUBLIC, get memPeak() { return memPeak; }, resetMemPeak: function () { memPeak = 0; memPeakZ = [0, 0, 0]; }, closeRoomPanel: closeRoomPanel, get roomPanelRoom() { return rpRoom; }, clockHeld: clockHeld,
    screenRect: function (f, x, w) { var r = canvas.getBoundingClientRect(), xy = worldToScreen(f, x); return { left: r.left + xy[0] / view.dpr, top: r.top + xy[1] / view.dpr, width: S2((w || 1) * G.cellPx) / view.dpr, height: S2(G.floorPx) / view.dpr }; },
    roomRect: function (i) { var rm = base.rooms[i || 0]; return rm ? DWApp.screenRect(rm.f, rm.x, rm.w) : null; },
    openPicker: openPicker, setGameMenu: setGameMenu, get gameMenuOpen() { return !!(elGM && elGM.classList.contains('open')); }, openOffer: openOffer, offerDo: offerDo, get offerAt() { return offerAt; }, devWave: devWave,
    openLoadout: function (r, strip) { openLoadout(r || barracks(), strip ? 'strip' : 'test'); }, get gearSlot() { return gearSlot; }, get stripMode() { return stripMode(); }, closeLoadout: closeLoadout, closeFromCloseup: function () { closeRoomPanel(); closeLoadout(); flyBack(); }, get cuHist() { return cuHist; }, get loadoutOpen() { return loadoutOpen(); }, get loadoutPicking() { return loPick; }, get pickShift() { return pickShift; },
    openPicker: openPicker, pickRoom: pickRoom, get pickerAt() { return pickerAt; }, ROOM_TYPES: ROOM_TYPES, flyToRoom: flyToRoom, get flying() { return !!fly; }, openCard: openCard, closeCard: closeCard, get cardPid() { return cardPid; }, openMissionCard: openMissionCard, closeMissionCard: closeMissionCard, get missionCardType() { return mcType; }, setRpTab: setRpTab, get rpTab() { return rpTab; }, get slotAnim() { return slotAnim; }, fillLoadout: fillLoadout, barracks: barracks,
    lookAt: function (f, x) { fly = null; var z = zf(); cam.x = Math.round(x * G.cellPx + G.cellPx / 2 - view.w / z / 2); cam.y = Math.max(0, Math.round(G.skyPx + f * G.floorPx + G.floorPx / 2 - view.h / z / 2)); draw(); },
    tutorialCells: function () {
      var sx = base.stairsX, dig = null, build = null, i;
      for (i = 1; i <= 8 && !dig; i++) { if (base.canDig(1, sx + i)) dig = { f: 1, x: sx + i }; else if (base.canDig(1, sx - i)) dig = { f: 1, x: sx - i }; }
      function okB(x) { if (!base.canPlaceRoom(1, x, NEW_W)) return false; for (var j = 0; j < NEW_W; j++) if (base.starterAt(1, x + j) != null) return false; return true; }
      for (i = 1; i <= 6 && !build; i++) { if (okB(sx + i)) build = { f: 1, x: sx + i }; else if (okB(sx - i - 1)) build = { f: 1, x: sx - i - 1 }; }
      for (i = 1; i <= 6 && !build; i++) { if (base.canPlaceRoom(1, sx + i, NEW_W)) build = { f: 1, x: sx + i }; else if (base.canPlaceRoom(1, sx - i - 1, NEW_W)) build = { f: 1, x: sx - i - 1 }; }
      return { dig: dig, build: build };
    } };
  showZoomLabel(); tickerFrame(); draw();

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
        var rb = new S.Base({ seed: 5 }); setBase(rb); rb.runTicks(10);
        ticker.showPlaceholders = true;
        var realPerfNow = performance.now, realDateNow = Date.now, fake = rb.tick * rb.settings.tickRealMs, dateBase = realDateNow.call(Date);
        try {
          performance.now = function () { return fake; }; Date.now = function () { return dateBase + fake; };
          tickerFrame();
          ticker.current = { id: 'HOLD', text: 'r5 R1 held line', placeholder: false, status: false }; ticker.currentSince = baseMs(); shownMsg = null;
          rb._event('build-start', { type: 'quartermaster', f: 1, x: rb.stairsX + 1, w: NEW_W }); tickerFrame();
          function snap() { return JSON.stringify({ q: ticker.queue.map(function (m) { return [m.id, m.queuedAt, m.n]; }), d: ticker.dropped.length, cur: ticker.current && ticker.current.id }); }
          var before = snap(), q0 = ticker.queue.map(function (m) { return m.id; });
          out.p1WiringTk04Queued = q0.indexOf('TK-04') >= 0;
          document.getElementById('bMenu').click();
          var tick0w = rb.tick; last = null; frame(fake);
          for (var k = 1; k <= 1200; k++) { fake += 100; frame(fake); }
          out.p1WiringFrameSpanMs = 120000; out.p1WiringTicksWhileMenu = rb.tick - tick0w;
          out.p1WiringQueueBefore = before; out.p1WiringQueueAfter = snap();
          out.p1WiringUnchanged = out.p1WiringTk04Queued && before === out.p1WiringQueueAfter && rb.tick === tick0w;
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
      setBase(ob); [ob, ctl].forEach(function (b) { b.staffRoom(b.rooms.filter(function (r) { return r.type === 'hydroponics'; })[0], 4); b.staffRoom(b.rooms.filter(function (r) { return r.type === 'power plant'; })[0], 4); });
      var room = ob.rooms.filter(function (r) { return r.type === 'hydroponics'; })[0], rk = C.chunkKeyFor(room.f, room.x, chunkOpts());
      function farmWork(b) { return b.world.farmShift.reduce(function (a, v) { return a + v; }, 0) + b.world.dayLog.reduce(function (a, d) { return a + d.harvest; }, 0); }
      cam.x = 500 * G.cellPx; cam.y = 40 * G.floorPx; draw();
      out.offscreenChunkLoadedBefore = cache.loaded.has(rk);
      var out0 = farmWork(ob), everLoaded = false; last = null; t = 50000;
      for (i = 0; i < 3000; i++) { t += 100; frame(t); if (cache.loaded.has(rk)) everLoaded = true; }
      ctl.runTicks(ob.tick);
      out.offscreenTicks = ob.tick; out.offscreenOutputGain = farmWork(ob) - out0; out.offscreenChunkEverLoaded = everLoaded;
      out.offscreenMatchesControl = JSON.stringify(ob.snapshot()) === JSON.stringify(ctl.snapshot());
      out.brokeWhileUnloaded = 'retired (M2: no breakdown rule)'; out.brokenShownOnReturn = 'retired (M2: no breakdown rule)';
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

