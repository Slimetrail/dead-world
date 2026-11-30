/* Dead World - M1-B r7 base test: box only, not the stack pick, grey placeholders. Browser view, no art files.
 * r7 (EVE-CHECK-M1B-r6 F1/F3): labels and this header only. APP-CLOCK-1 now strips comments and strings and scans all of src/
 *     plus index.html, so the r6 warning about comments is gone. F3's canvas-text hook lives in tests/browser-check.js.
 * r6 (EVE-CHECK-M1B-r5 S1): label only in this file.
 * r5 (EVE-CHECK-M1B-r4): R1 self-test for the P1 app wiring (menu open + frames 120 s later leave the ticker queue and
 *     dropped list unchanged, with performance.now stubbed to the frame clock); R2 required render control ?stretch=1
 *     (canvas CSS size = backing/dpr x 1.03, ResizeObserver off). Design carry-over (Jeremy 1:24/1:27 PM ET): no tyranny
 *     meter in the base top bar or on a trial screen (this prototype never had one, and has no trial screen); the command
 *     center room is NOT tappable yet, so its menu (where the meter will live) is NOT BUILT YET.
 * r3 (EVE-CHECK-M1B-r2 Q1): the canvas POSITION and SIZE are snapped to whole device pixels for any devicePixelRatio
 * (top = ceil(topBarCss x dpr) / dpr), and the backing is matched to the device-pixel box Chrome reports.
 * r3 Q5: ticker and top bars wrap on narrow/portrait screens; ticker text never below 12 CSS px, never cut.
 * r4: ticker runs on base-clock time (P1); frame timer reset when the tab becomes visible again (P3); ?halfpx=1 failing
 *     control (canvas half a device pixel off); the grey in-canvas label wraps so it is never cut (d).
 * r2 (EVE-CHECK-M1B P6): the canvas backing store is sized in DEVICE pixels (CSS size x devicePixelRatio, whole pixels)
 * and everything is drawn 1:1 in device pixels, so the browser never rescales the canvas. World geometry is in device px.
 * r2 add-on: top ticker strip driven by sim events (src/ticker.js), whole lines only.
 */
(function () {
  'use strict';
  var S = window.DWSim, C = window.DWChunks, T = window.DWTicker, G = C.GEOM;
  var qs = new URLSearchParams(location.search);
  var R2POS = !!qs.get('r2pos'); // TEST-ONLY report-only control: r2 placement (top 94 CSS px, not snapped)
  // TEST-ONLY controls, canvas half a device pixel off the grid:
  //   ?halfpx=1  Eve's spec: canvas top = (topDev + 0.5) / dpr. Chrome snaps a positioned element's paint offset to whole device
  //              pixels, so this one may still match (reported, see README).
  //   ?halfpx=2  the same half pixel as a composited transform (translateY(0.5/dpr px), will-change: transform). Tried as a way to
  //              force resampling; headless Chrome snapped this too (sticker still byte-exact), so it is reported only.
  var HALFPX = +(qs.get('halfpx') || 0);
  var STRETCH = !!qs.get('stretch'); // r5 R2: TEST-ONLY required render control: CSS size = backing/dpr x 1.03 (browser must rescale)
  var settings = {};
  qs.forEach(function (v, k) { if (k.indexOf('set.') === 0) { var n = k.slice(4); settings[n] = v === 'true' ? true : v === 'false' ? false : +v; } });
  var base, ticker;
  function setBase(b) { base = b; ticker = new T.Ticker({ seed: b.seed, showPlaceholders: b.settings.tickerShowPlaceholders, cfg: T.Ticker.cfgFromSettings(b.settings) }); ticker.consume(base); shownMsg = null; if (cache) cache.clear(); }
  function baseMs() { return base.tick * base.settings.tickRealMs; } // r4 P1: the ticker's only clock
  var shownMsg = null;
  var cache = null;
  setBase(new S.Base({ seed: +(qs.get('seed') || 1), settings: settings }));
  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var cam = { x: -2 * G.cellPx, y: 0 }, mode = null, view = { w: 0, h: 0, cssW: 0, cssH: 0, dpr: 1, topDev: 0, observed: null };
  var elTop = document.getElementById('top'), elMenu = document.getElementById('menu');
  function chunkOpts() { return { chunkW: base.settings.chunkWidthCells, chunkFloors: base.settings.chunkFloors, marginX: base.settings.chunkMarginX, marginY: base.settings.chunkMarginY }; }

  // P6 + Q1: backing in device pixels, and the canvas box itself starts and ends on whole device pixels at ANY dpr.
  function resize() {
    var realDpr = window.devicePixelRatio || 1;
    var dpr = qs.get('r1backing') ? 1 : realDpr; // ?r1backing=1: TEST-ONLY negative control (r1 behaviour, browser rescales)
    sizeTicker();
    var topCss = elTop.getBoundingClientRect().height;
    var topDev, bw, bh;
    if (R2POS) { // r2 behaviour, kept only as the failing control
      topCss = 94; topDev = topCss * dpr; bw = Math.round(window.innerWidth * dpr); bh = Math.round(Math.max(1, window.innerHeight - topCss) * dpr);
      canvas.style.top = topCss + 'px';
    } else {
      topDev = Math.ceil(topCss * dpr - 1e-6);                   // first whole device pixel below the bars
      bw = Math.floor(window.innerWidth * dpr + 1e-6);           // whole device pixels that fit the window
      bh = Math.max(1, Math.floor(window.innerHeight * dpr + 1e-6) - topDev);
      canvas.style.top = ((HALFPX === 1 ? topDev + 0.5 : topDev) / dpr) + 'px';
      if (HALFPX === 2) { canvas.style.willChange = 'transform'; canvas.style.transform = 'translateY(' + (0.5 / dpr) + 'px)'; }
    }
    canvas.style.left = '0px';
    canvas.width = bw; canvas.height = bh;
    canvas.style.width = (bw / dpr) + 'px'; canvas.style.height = (bh / dpr) + 'px';
    if (STRETCH) { canvas.style.width = (bw / dpr * 1.03) + 'px'; canvas.style.height = (bh / dpr * 1.03) + 'px'; }
    elMenu.style.top = (topDev / dpr) + 'px';
    view.w = bw; view.h = bh; view.cssW = bw / dpr; view.cssH = bh / dpr; view.dpr = dpr; view.topDev = topDev;
    ctx.imageSmoothingEnabled = false; // NO-SMOOTH: set again after every resize (resizing resets it)
  }
  // Chrome reports the canvas box in exact device pixels; if layout rounding ever disagrees with our backing, match it.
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

  // ---- chunk pictures: grey placeholder canvases (device px), made on load, dropped on unload ----
  var GREY = { rock: '#4a4a4a', open: '#8a8a8a', room: '#b4b4b4', stairs: '#9c9c9c', dig: '#606060', sky: '#2e2e2e', line: '#2a2a2a', broken: '#707070' };
  function roomById(id) { for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].id === id) return base.rooms[i]; return null; }
  function chunkSig(row, col) {
    var o = chunkOpts(), s = '';
    for (var ff = 0; ff < o.chunkFloors; ff++) for (var i = 0; i < o.chunkW; i++) {
      var f = row * o.chunkFloors + ff, x = col * o.chunkW + i, c = base.cell(f, x), r = c.room ? roomById(c.room) : null;
      s += c.t[0] + (c.digging ? 'd' : '') + (r ? r.id + (r.broken ? 'B' : '') : '') + '|';
    }
    return s;
  }
  function makeChunkPic(row, col) {
    var o = chunkOpts(), cv = document.createElement('canvas');
    cv.width = o.chunkW * G.cellPx; cv.height = o.chunkFloors * G.floorPx;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    for (var ff = 0; ff < o.chunkFloors; ff++) {
      var f = row * o.chunkFloors + ff, py = ff * G.floorPx;
      for (var i = 0; i < o.chunkW; i++) {
        var x = col * o.chunkW + i, c = base.cell(f, x), px = i * G.cellPx;
        g.fillStyle = c.digging ? GREY.dig : GREY[c.t] || GREY.rock; g.fillRect(px, py, G.cellPx, G.floorPx);
        g.fillStyle = GREY.line; g.fillRect(px, py + G.floorPx - 32, G.cellPx, 32); // floor slab (1 step = 32 px)
        if (c.t === 'stairs') { g.fillStyle = '#333'; for (var s = 0; s < 8; s++) g.fillRect(px + 16 + s * 12, py + G.floorPx - 32 - (s + 1) * 30, 16, 6); }
      }
      base.rooms.forEach(function (r) {
        if (r.f !== f) return;
        var lx = (r.x - col * o.chunkW) * G.cellPx; if (lx + r.w * G.cellPx < 0 || lx > cv.width) return;
        g.strokeStyle = '#222'; g.lineWidth = 4; g.strokeRect(lx + 4, py + 8, r.w * G.cellPx - 8, G.floorPx - 44);
        g.fillStyle = '#111'; g.font = '24px monospace'; g.fillText(r.type, lx + 14, py + 40); g.fillText(r.w + ' cells', lx + 14, py + 68);
        if (r.broken) { g.fillStyle = GREY.broken; g.fillRect(lx + 14, py + 80, 96, 40); g.fillStyle = '#111'; g.fillText('BROKEN', lx + 18, py + 108); }
      });
    }
    return { canvas: cv, sig: chunkSig(row, col), bytes: cv.width * cv.height * 4, release: function () { cv.width = 0; cv.height = 0; } };
  }
  cache = new C.ChunkCache(makeChunkPic);

  function worldToScreen(f, x) { return [x * G.cellPx - cam.x, G.skyPx + f * G.floorPx - cam.y]; }
  function onScreen(sx, sy) { return sx > -G.cellPx && sx < view.w && sy > -G.floorPx && sy < view.h; }

  // test sticker (grey placeholder, not art) for the pixel-exact check: drawn 1:1 at whole device pixels
  var sticker = null, STICKER_AT = { x: 64, y: 64 };
  if (window.DWTestSticker) { var im = new Image(); im.onload = function () { sticker = im; }; im.src = window.DWTestSticker.dataUrl; }
  var showSticker = !!qs.get('sticker') || !!qs.get('selftest');

  function draw() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = GREY.sky; ctx.fillRect(0, 0, view.w, view.h);
    var o = chunkOpts(), vc = C.visibleChunks(cam, view, o, G);
    cache.loaded.forEach(function (pic, k) { var p = k.split(':'); if (pic.sig !== chunkSig(+p[0], +p[1])) cache.invalidate(k); });
    cache.sync(vc.wanted);
    vc.onScreen.forEach(function (k) {
      var p = k.split(':'), pic = cache.loaded.get(k), xy = worldToScreen(+p[0] * o.chunkFloors, +p[1] * o.chunkW);
      ctx.drawImage(pic.canvas, Math.round(xy[0]), Math.round(xy[1])); // whole device pixels, no scale arguments
    });
    base.jobs.forEach(function (j) {
      var xy = worldToScreen(j.f, j.x); if (!onScreen(xy[0], xy[1])) return;
      ctx.fillStyle = '#222'; ctx.fillRect(Math.round(xy[0]) + 4, Math.round(xy[1]) + G.floorPx - 56, j.w * G.cellPx - 8, 16);
      ctx.fillStyle = '#ddd'; ctx.fillRect(Math.round(xy[0]) + 4, Math.round(xy[1]) + G.floorPx - 56, Math.floor((j.w * G.cellPx - 8) * j.done / j.need), 16);
    });
    var stack = {};
    base.people.forEach(function (p) {
      if (!p.alive) return;
      var xy = worldToScreen(p.f, p.x); if (!onScreen(xy[0], xy[1])) return;
      var k = p.f + ',' + p.x, n = stack[k] = (stack[k] || 0) + 1;
      var sx = Math.round(xy[0]) + 12 + ((n - 1) % 4) * 28, sy = Math.round(xy[1]) + G.floorPx - 32 - 40 - Math.floor((n - 1) / 4) * 44;
      ctx.fillStyle = p.bitten ? '#cfcfcf' : '#e8e8e8';
      if (p.armed) ctx.fillRect(sx, sy, 22, 40); else { ctx.beginPath(); ctx.arc(sx + 11, sy + 20, 11, 0, 7); ctx.fill(); }
    });
    base.zombies.forEach(function (z) {
      if (!z.alive) return;
      var xy = worldToScreen(z.f, z.x); if (!onScreen(xy[0], xy[1])) return;
      var sx = Math.round(xy[0]) + 60, sy = Math.round(xy[1]) + G.floorPx - 32;
      ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 30, sy); ctx.lineTo(sx + 15, sy - 60); ctx.fill();
    });
    if (showSticker && sticker) ctx.drawImage(sticker, STICKER_AT.x, STICKER_AT.y);
    drawCanvasLabel();
    hud(vc);
  }

  // (d) the grey in-canvas label wraps by words to the canvas width, so it is never cut (the top bar also carries it)
  var CANVAS_LABEL = 'M1-B r7 base test, box only, not the stack pick, grey placeholders';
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
    elClock.textContent = base.clockText() + (base.menuOpen ? '  [PAUSED: menu]' : '');
    var w = base.wave || base.lastWave;
    elStatus.textContent = 'lowest ' + T.levelName(base.lowestLevel()) + ' | jobs ' + base.jobs.length +
      ' | wave ' + (base.wave ? ('LIVE z=' + base.zombies.filter(function (z) { return z.alive; }).length) : (w ? 'ended: ' + w.endReason : 'none')) +
      ' | chunks ' + cache.loaded.size + ' (' + (cache.textureBytes() / 1048576).toFixed(1) + ' MB) | DPR ' + view.dpr;
  }

  // ---- ticker strip: whole lines only. A new line rolls in from below as a whole; it never scrolls sideways or gets cut. ----
  // Q5: the font is fixed at 13 CSS px and NEVER goes below TICKER_MIN_PX (12 CSS px). A line that is wider than the strip
  // WRAPS. The strip height is set (per screen size) to fit the longest possible line, so every line is shown whole.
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
    elTicker.style.height = (h + 8 + 1) + 'px'; // content h + 4+4 padding + 1 border (border-box)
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
    ticker.advance(baseMs()); // base clock: frozen while the menu is open or the tab is hidden

    if (ticker.current !== shownMsg) showLine(ticker.current);
  }
  function lineFits() {
    var r = elLine.getBoundingClientRect(), s = elTicker.getBoundingClientRect(), fs = parseFloat(getComputedStyle(elLine).fontSize);
    // whole line visible: no sideways overflow, all wrapped rows inside the strip's content box (strip minus 4+4 padding and 1 border), font >= 12
    return { fits: elLine.scrollWidth <= elLine.clientWidth && elLine.scrollHeight <= elTicker.clientHeight - 8 && r.left >= 0 && r.right <= window.innerWidth + 0.5 && r.bottom <= s.bottom - 5 + 0.5 && fs >= TICKER_MIN_PX,
      scrollW: elLine.scrollWidth, clientW: elLine.clientWidth, scrollH: elLine.scrollHeight, stripH: elTicker.clientHeight, stripW: Math.round(s.width), fontPx: fs,
      rows: Math.round(elLine.scrollHeight / TICKER_LINE_PX) };
  }

  // ---- input (pointer coordinates converted to device px) ----
  var menu = document.getElementById('menu');
  function setMenu(open) { if (open) base.openMenu(); else base.closeMenu(); menu.classList.toggle('open', open); }
  document.getElementById('bMenu').onclick = function () { setMenu(!base.menuOpen); };
  document.getElementById('bClose').onclick = function () { setMenu(false); };
  ['bDig', 'bRoom', 'bStairs'].forEach(function (id) {
    var b = document.getElementById(id);
    b.onclick = function () { mode = mode === b.dataset.mode ? null : b.dataset.mode; document.querySelectorAll('#hud button[data-mode]').forEach(function (o) { o.classList.toggle('on', o.dataset.mode === mode); }); };
  });
  document.getElementById('bWave').onclick = function () { if (!base.wave && !base.menuOpen) base.startWave({ zombies: 10 }); };
  var tbl = document.getElementById('settings');
  Object.keys(S.SETTING_INFO).forEach(function (k) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + k + '</td><td>' + base.settings[k] + '</td><td>' + S.SETTING_INFO[k][1] + '</td>'; tbl.appendChild(tr); });
  var drag = null;
  canvas.addEventListener('mousedown', function (e) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false }; });
  window.addEventListener('mousemove', function (e) { if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.x = Math.round(drag.cx - dx * view.dpr); cam.y = Math.max(0, Math.round(drag.cy - dy * view.dpr)); });
  window.addEventListener('mouseup', function (e) {
    if (drag && !drag.moved && !base.menuOpen) {
      var r = canvas.getBoundingClientRect(), wx = (e.clientX - r.left) * view.dpr + cam.x, wy = (e.clientY - r.top) * view.dpr + cam.y - G.skyPx;
      var f = Math.floor(wy / G.floorPx), x = Math.floor(wx / G.cellPx);
      if (f >= 0) { if (mode === 'dig') base.dig(f, x); else if (mode === 'room') base.placeRoom('new room', f, x, 2); else if (mode === 'stairs') base.placeStairs(f, x); }
    }
    drag = null;
  });
  window.addEventListener('keydown', function (e) {
    var s = G.cellPx; if (e.key === 'ArrowLeft') cam.x -= s; if (e.key === 'ArrowRight') cam.x += s; if (e.key === 'ArrowUp') cam.y = Math.max(0, cam.y - s); if (e.key === 'ArrowDown') cam.y += s;
    if (e.key === 'Escape') setMenu(!base.menuOpen);
  });

  // ---- loop: real time drives the base clock; menus stop it ----
  var last = null;
  // r4 P3: when the tab comes back, the first frame advances 0 ticks (reset the frame timer)
  document.addEventListener('visibilitychange', function () { last = null; });
  window.addEventListener('pageshow', function () { last = null; });
  function frame(t) { if (last != null) base.update(t - last); last = t; tickerFrame(t); draw(); if (!selftest) requestAnimationFrame(frame); }

  // ---- scenes for screenshots ----
  var selftest = !!qs.get('selftest');
  resize(); requestAnimationFrame(function () { resize(); draw(); }); // second pass after fonts/layout settle
  var scene = qs.get('scene');
  if (scene === 'dig') { base.dig(1, base.stairsX + 5); base.dig(1, base.stairsX + 6); base.runTicks(base.ticksPerShift() / 8 * 7); base.placeRoom('test room', 1, base.stairsX - 4, 2); base.runTicks(400); cam.y = G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (scene === 'wave') setBase(S.scriptedWaveScenario(+(qs.get('seed') || 3), settings, +(qs.get('waveTicks') || 60)));
  if (scene === 'wave') { var zs = base.zombies.filter(function (z) { return z.alive; }).sort(function (a, b) { return a.x - b.x; }); if (zs.length) cam.x = (zs[zs.length - 1].x - 12) * G.cellPx; }
  if (scene === 'menu') setMenu(true);
  if (scene === 'deep') { cam.y = 2 * G.floorPx; cam.x = (base.stairsX - 5) * G.cellPx; }
  if (qs.get('camx')) cam.x = +qs.get('camx'); if (qs.get('camy')) cam.y = +qs.get('camy');

  window.DWApp = { get base() { return base; }, get ticker() { return ticker; }, cam: cam, view: view, get cache() { return cache; }, draw: draw, setMenu: setMenu, ctx: ctx, canvas: canvas, frame: frame,
    showLine: showLine, lineFits: lineFits, resize: resize, canvasLabelLines: canvasLabelLines, chunkOpts: chunkOpts, setBase: setBase, STICKER_AT: STICKER_AT, get stickerReady() { return !!sticker; } };
  tickerFrame(); draw();

  if (selftest) {
    window.DWSelftest = function () {
      var out = {}, b0 = base;
      out.label = document.getElementById('label').textContent.indexOf('M1-B r7 base test') >= 0 && document.getElementById('label').textContent.indexOf('not the stack pick') >= 0;
      // P6: backing store in device pixels
      var rect = canvas.getBoundingClientRect();
      out.dpr = window.devicePixelRatio; out.cssW = rect.width; out.cssH = rect.height; out.backingW = canvas.width; out.backingH = canvas.height;
      out.backingIsCssTimesDpr = Math.abs(canvas.width - rect.width * out.dpr) < 0.05 && Math.abs(canvas.height - rect.height * out.dpr) < 0.05;
      out.canvasTopDevicePx = rect.top * out.dpr; out.canvasLeftDevicePx = rect.left * out.dpr;
      out.canvasRightDevicePx = rect.right * out.dpr; out.canvasBottomDevicePx = rect.bottom * out.dpr;
      function whole(v) { return Math.abs(v - Math.round(v)) <= 0.001; } // r4: whole device pixel within +-0.001
      out.canvasOnWholeDevicePx = whole(out.canvasTopDevicePx) && whole(out.canvasLeftDevicePx) && whole(out.canvasRightDevicePx) && whole(out.canvasBottomDevicePx);
      out.observedDevicePxBox = view.observed; out.backingCorrected = view.backingCorrected || 0; out.observerError = view.observerError || null;
      out.backingMatchesObservedBox = !!view.observed && view.observed.w === canvas.width && view.observed.h === canvas.height;
      out.imageSmoothingEnabled = ctx.imageSmoothingEnabled;
      var cssIR = getComputedStyle(canvas).imageRendering; out.cssImageRendering = cssIR;
      out.cssPixelatedOrCrisp = cssIR === 'pixelated' || cssIR === 'crisp-edges';
      out.cssFilter = getComputedStyle(canvas).filter;
      // test sticker: read back the drawn pixels from the backing store (Node compares with the PNG bytes)
      draw();
      var st = window.DWTestSticker, id = ctx.getImageData(STICKER_AT.x, STICKER_AT.y, st.w, st.h);
      var bin = ''; for (var i = 0; i < id.data.length; i++) bin += String.fromCharCode(id.data[i]);
      out.stickerDrawnRGBA_b64 = btoa(bin); out.stickerAt = STICKER_AT; out.stickerW = st.w; out.stickerH = st.h; out.stickerSha256 = st.sha256;
      // r4 P3: a 60 s gap after the tab becomes visible again advances 0 ticks; the same gap without the event advances 10 (control)
      last = null; var tv = 200000; frame(tv); var tv0 = b0.tick; frame(tv + 60000); out.gapWithoutVisibilityEventTicks = b0.tick - tv0;
      tv += 60000; frame(tv); tv0 = b0.tick; document.dispatchEvent(new Event('visibilitychange')); frame(tv + 60000); out.gapAfterVisibilityEventTicks = b0.tick - tv0;
      frame(tv + 60100); out.ticksOnNextFrame = b0.tick - tv0;
      last = null;
      // (d) canvas label wraps inside the canvas
      var cl = canvasLabelLines(); out.canvasLabelRows = cl.lines.length; out.canvasLabelFits = cl.widths.every(function (w) { return w <= cl.max; }) && cl.lines.join(' ') === CANVAS_LABEL;
      // menu pause through the real UI button and the real frame loop function
      var t = 1000; frame(t); var tick0 = b0.tick;
      document.getElementById('bMenu').click();
      for (i = 0; i < 300; i++) { t += 100; frame(t); }
      out.menuTicksAdvanced = b0.tick - tick0;
      document.getElementById('bClose').click();
      var tick1 = b0.tick; for (i = 0; i < 50; i++) { t += 100; frame(t); }
      out.afterCloseTicksAdvanced = b0.tick - tick1;
      // r5 R1 (EVE-CHECK-M1B-r4): P1 WIRING through app.js. A TK-09 line waits behind a held line; the menu is opened with the
      // real button; frame() is called with timestamps up to 120 s later, and performance.now / Date.now are stubbed to follow
      // the same frame clock, so ANY real-time source fed to ticker.advance would see 120 s pass and drop or show the line.
      // The ticker queue and dropped list must be unchanged (base clock frozen). Eve's mutant b_realtime must fail this.
      (function () {
        var rb = new S.Base({ seed: 5, settings: { breakdownOddsPerRoomPerDay: 0 } }); setBase(rb); rb.runTicks(10);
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
          for (var k = 1; k <= 1200; k++) { fake += 100; frame(fake); } // 120 s of frame timestamps
          out.p1WiringFrameSpanMs = 120000; out.p1WiringTicksWhileMenu = rb.tick - tick0w;
          out.p1WiringQueueBefore = before; out.p1WiringQueueAfter = snap();
          out.p1WiringUnchanged = out.p1WiringTk09Queued && before === out.p1WiringQueueAfter && rb.tick === tick0w;
          document.getElementById('bClose').click();
        } finally { performance.now = realPerfNow; Date.now = realDateNow; last = null; setBase(b0); }
      })();
      // chunk unload
      cam.x = 0; cam.y = 0; draw(); var near = Array.from(cache.loaded.keys());
      out.chunksLoadedAtStart = near.length; out.textureMBAtStart = +(cache.textureBytes() / 1048576).toFixed(1);
      cam.x = 400 * G.cellPx; cam.y = 30 * G.floorPx; draw();
      var vc = C.visibleChunks(cam, view, chunkOpts(), G), want = new Set(vc.wanted);
      out.loadedOutsideWanted = Array.from(cache.loaded.keys()).filter(function (k) { return !want.has(k); }).length;
      out.nearChunksStillLoaded = near.filter(function (k) { return cache.loaded.has(k); }).length;
      out.loadedNow = cache.loaded.size; out.onScreenNow = vc.onScreen.length; out.textureMBNow = +(cache.textureBytes() / 1048576).toFixed(1);
      // P3 real off-screen test through the real frame loop and chunk cache:
      // hydroponics staffed with 3 of the 10, chunk unloaded, 3000 frames run; output must advance while unloaded and
      // equal a never-scrolled control base; then the room breaks while unloaded and shows BROKEN on return.
      var ob = new S.Base({ seed: 4242 }), ctl = new S.Base({ seed: 4242 });
      setBase(ob); [ob, ctl].forEach(function (b) { var r = b.rooms[3]; r.trackIdle = true; b.staffRoom(r, 3, false); });
      var room = ob.rooms[3], rk = C.chunkKeyFor(room.f, room.x, chunkOpts());
      cam.x = 500 * G.cellPx; cam.y = 40 * G.floorPx; draw();
      out.offscreenChunkLoadedBefore = cache.loaded.has(rk);
      var out0 = room.output, everLoaded = false; last = null; t = 50000;
      for (i = 0; i < 3000; i++) { t += 100; frame(t); if (cache.loaded.has(rk)) everLoaded = true; }
      ctl.runTicks(ob.tick); // control never scrolled (no view at all)
      out.offscreenTicks = ob.tick; out.offscreenOutputGain = room.output - out0; out.offscreenChunkEverLoaded = everLoaded;
      out.offscreenMatchesControl = room.output === ctl.rooms[3].output && room.workTicks === ctl.rooms[3].workTicks && room.idleTicks === ctl.rooms[3].idleTicks;
      ob.settings.breakdownOddsPerRoomPerDay = 1; var toDay = ob.ticksPerDay() - (ob.tick % ob.ticksPerDay()) + 2;
      for (i = 0; i < toDay; i++) { t += 100; frame(t); if (cache.loaded.has(rk)) everLoaded = true; }
      out.brokeWhileUnloaded = room.broken && !everLoaded && !cache.loaded.has(rk);
      cam.x = room.x * G.cellPx - 64; cam.y = 0; draw();
      var pic = cache.loaded.get(rk), lx = (room.x - Math.floor(room.x / chunkOpts().chunkW) * chunkOpts().chunkW) * G.cellPx, ly = (room.f % chunkOpts().chunkFloors) * G.floorPx;
      var px = pic ? pic.canvas.getContext('2d').getImageData(lx + 16, ly + 82, 1, 1).data : null;
      out.brokenShownOnReturn = !!pic && pic.sig.indexOf(room.id + 'B') >= 0 && !!px && px[0] === 0x70 && px[1] === 0x70 && px[2] === 0x70;
      setBase(b0); cam.x = -2 * G.cellPx; cam.y = 0; draw();
      out.smoothingAfterDraw = ctx.imageSmoothingEnabled;
      return out;
    };
    window.DWTickerFit = function (texts) {
      return texts.map(function (tx) { showLine({ text: tx, id: 'fit', placeholder: tx.indexOf('PLACEHOLDER') === 0 }); elLine.classList.remove('roll'); /* measured at rest, after the roll-in */ var f = lineFits(); f.len = tx.length; f.shown = elLine.textContent === tx; return f; });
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
