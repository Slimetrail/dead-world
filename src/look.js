(function () {
  'use strict';
  var G = window.DWChunks.GEOM, CW = G.cellPx, FH = G.floorPx, SKY = G.skyPx, IH = FH - 32;

  var ZOOMS = [
    { name: 'overview', s: 0.5, art: 1, chunkW: 1, chunkFloors: 1, marginX: 0, marginY: 0, budgetMB: 12, spriteCapMB: 0 },
    { name: 'normal', s: 1, art: 2, chunkW: 2, chunkFloors: 1, marginX: 0, marginY: 0, budgetMB: 22, spriteCapMB: 4 },
    { name: 'close', s: 2, art: 4, chunkW: 1, chunkFloors: 1, marginX: 0, marginY: 0, budgetMB: 26, spriteCapMB: 4.5 }
  ];
  var ART = ZOOMS.map(function (z) {
    var R = window.DWRasterFor(z.art); return { R: R, RM: window.DWRoomsFor(R), SP: z.art > 1 ? window.DWSpritesFor(R) : null };
  });
  var LF = window.DWLife;

  var PAL = { sky: '#0b0d13', skyline: '#14161d', skyline2: '#101218', ground: '#241c15', groundTop: '#3a2c20', slab: '#17181b', slabTop: '#2a2c31',
    wall: '#060708', frame: '#0b0c0e', frameHi: '#272a30', hall: '#13151a', hallSeam: '#0f1115', hallFloor: '#202226', sil: '#0a0b0d', shaft: '#101216',
    wood: '#4a3a28', amber: '#e0a040', warn: '#c42a22', off: '#26272a' };
  var LIGHT = {
    'command center': { hue: 214, rgb: [74, 140, 255], prop: 'screens' },
    'medical':        { hue: 172, rgb: [150, 236, 224], prop: 'cabinet' },
    'power plant':    { hue: 46,  rgb: [255, 200, 60], prop: 'wheel' },
    'hydroponics':    { hue: 125, rgb: [96, 226, 110], prop: 'racks' },
    'barracks':       { hue: 24,  rgb: [255, 150, 74], prop: 'bunks' },
    'new room':       { hue: 280, rgb: [190, 130, 240], prop: 'bench' }
  };
  function lightFor(type) { return LIGHT[type] || LIGHT['new room']; }
  function hexOf(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
  var DARK = [18, 20, 24];
  function hash(x, y, s) { return ART[1].R.hash(x, y, s); }

  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
  function ell(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  function ring(g, x, y, r, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); }
  function line(g, x0, y0, x1, y1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

  function kindAt(base, f, x) { if (f < 0) return 'air'; var c = base.cell(f, x); if (c.digging) return 'dig'; return f === 0 && c.t === 'open' ? 'outside' : c.t; }
  function roomOf(base, f, x) { var c = base.cell(f, x); if (!c.room) return null; for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].id === c.room) return base.rooms[i]; return null; }
  function sigCell(base, f, x) { var c = base.cell(f, x), r = c.room ? roomOf(base, f, x) : null; return c.t[0] + (c.digging ? 'd' : '') + (r ? r.id + (r.broken ? 'B' : '') : ''); }

  function chunkSig(base, zi, row, col) {
    var z = ZOOMS[zi], s = zi + '|';
    for (var f = row * z.chunkFloors - 1; f <= (row + 1) * z.chunkFloors; f++) for (var x = col * z.chunkW - 1; x <= (col + 1) * z.chunkW; x++) s += f < 0 ? '-' : sigCell(base, f, x) + ',';
    return s;
  }

  function drawOutside(g, x, Y) {
    var X = x * CW;
    rect(g, X, Y, CW, IH, PAL.sky);
    for (var k = 0; k < 3; k++) {
      var hgt = 60 + hash(x, k, 71) * 130, bx = X + k * 44 + hash(x, k, 72) * 10, bw = 30 + hash(x, k, 73) * 26;
      rect(g, bx, Y + IH - hgt, bw, hgt, k === 1 ? PAL.skyline2 : PAL.skyline);
      if (hash(x, k, 74) > 0.6) { rect(g, bx + 8, Y + IH - hgt + 20, 6, 8, '#2b2a1e'); }
      poly(g, [bx, Y + IH - hgt, bx + bw * 0.4, Y + IH - hgt - 10 - hash(x, k, 75) * 14, bx + bw * 0.7, Y + IH - hgt], k === 1 ? PAL.skyline2 : PAL.skyline);
    }
    rect(g, X, Y + IH, CW, 32, PAL.ground); rect(g, X, Y + IH, CW, 4, PAL.groundTop);
  }

  function drawHall(g, x, Y, f) {
    var X = x * CW;
    rect(g, X, Y, CW, IH, PAL.hall);
    rect(g, X + 62, Y, 3, IH, PAL.hallSeam);
    rect(g, X, Y + IH - 10, CW, 10, PAL.hallFloor);
    if (hash(f, x, 81) < 0.35) { rect(g, X + 52, Y + 8, 24, 5, '#9aa6b0'); poly(g, [X + 52, Y + 13, X + 76, Y + 13, X + 104, Y + IH - 10, X + 24, Y + IH - 10], 'rgba(154,166,176,0.06)'); }
  }
  function drawStairs(g, x, Y) {
    var X = x * CW;
    rect(g, X, Y, CW, IH, PAL.shaft);
    for (var i = 0; i < 8; i++) poly(g, [X + 12 + i * 13, Y + IH - i * 30, X + 12 + (i + 1) * 13, Y + IH - i * 30, X + 12 + (i + 1) * 13, Y + IH - (i + 1) * 30 + 4, X + 12 + i * 13, Y + IH - i * 30 - 26], '#1d2025');
    line(g, X + 14, Y + IH - 40, X + 118, Y + IH - 270, 3, '#3a3f47');
    rect(g, X + 54, Y + 6, 20, 4, '#7d8a96');
  }
  function drawDig(g, x, Y) {
    var X = x * CW;
    line(g, X + 20, Y + 10, X + 20, Y + IH, 6, PAL.wood); line(g, X + 108, Y + 10, X + 108, Y + IH, 6, PAL.wood);
    line(g, X + 20, Y + 30, X + 108, Y + IH - 20, 4, PAL.wood); line(g, X + 108, Y + 30, X + 20, Y + IH - 20, 4, PAL.wood);
    rect(g, X + 54, Y + 12, 18, 8, PAL.amber);
  }

  function drawRoom(g, r, top) {
    var L = lightFor(r.type), X = r.x * CW, W = r.w * CW, Y = top, H = IH - (r.f === 0 ? 40 : 0), y0 = Y + (r.f === 0 ? 40 : 0);
    var on = !r.broken, wallC = mix(DARK, L.rgb, on ? 0.1 : 0.03), lit = mix(L.rgb, [255, 255, 255], 0.35);
    if (r.f === 0) { rect(g, X, Y + 22, W, 18, '#1b1d22'); rect(g, X, Y + 22, W, 3, '#30333a'); }
    rect(g, X, y0, W, H, hexOf(wallC));
    rect(g, X, y0 + H - 12, W, 12, hexOf(mix(wallC, [0, 0, 0], 0.3)));
    var lamps = Math.max(1, Math.round(r.w / 2));
    for (var i = 0; i < lamps; i++) {
      var lx = X + W * (i + 0.5) / lamps;
      if (on) {
        poly(g, [lx - 14, y0 + 10, lx + 14, y0 + 10, lx + W / lamps * 0.48, y0 + H - 12, lx - W / lamps * 0.48, y0 + H - 12], rgba(L.rgb, 0.13));
        ell(g, lx, y0 + H - 12, W / lamps * 0.42, 7, rgba(L.rgb, 0.22));
        rect(g, lx - 14, y0 + 4, 28, 6, hexOf(lit));
      } else rect(g, lx - 14, y0 + 4, 28, 6, PAL.off);
    }
    drawProp(g, L.prop, X, y0, W, H, on ? L.rgb : [60, 60, 60], on);
    if (!on) { rect(g, X + 14, y0 + 14, 10, 10, PAL.warn); line(g, X + W - 40, y0 + 30, X + W - 28, y0 + 52, 2, '#d8d070'); line(g, X + W - 28, y0 + 52, X + W - 38, y0 + 60, 2, '#d8d070'); }
  }
  function rim(g, x0, y0, x1, y1, c) { line(g, x0, y0, x1, y1, 2, rgba(c, 0.75)); }
  function drawProp(g, kind, X, Y, W, H, c, on) {
    var S = PAL.sil, bot = Y + H - 12, glow = hexOf(mix(c, [255, 255, 255], 0.2));
    if (kind === 'screens') {
      var sx = X + 24, sw = W - 48, sh = H * 0.48, sy = bot - 40 - sh;
      rect(g, sx, sy, sw, sh, S); rim(g, sx, sy, sx + sw, sy, c);
      for (var j = 0; j < 2; j++) for (var i = 0; i < 3; i++) rect(g, sx + 10 + i * (sw - 20) / 3, sy + 10 + j * (sh - 14) / 2, (sw - 20) / 3 - 8, (sh - 14) / 2 - 8, on ? rgba(c, 0.55) : '#1a1b1e');
      poly(g, [X + W / 2 - 70, bot - 30, X + W / 2 + 70, bot - 30, X + W / 2 + 56, bot - 18, X + W / 2 - 56, bot - 18], S); rect(g, X + W / 2 - 8, bot - 18, 16, 18, S);
      if (on) rect(g, X + W / 2 - 50, bot - 33, 100, 3, glow);
    } else if (kind === 'cabinet') {
      var ch = H * 0.62, cx = X + 22, cy = bot - ch;
      rect(g, cx, cy, 64, ch, S); rim(g, cx, cy, cx + 64, cy, c);
      rect(g, cx + 26, cy + 26, 12, 36, PAL.warn); rect(g, cx + 14, cy + 38, 36, 12, PAL.warn);
      rect(g, X + W - 150, bot - 44, 124, 16, S); rect(g, X + W - 150, bot - 28, 8, 28, S); rect(g, X + W - 34, bot - 28, 8, 28, S);
      rect(g, X + W - 146, bot - 54, 34, 12, hexOf(mix(c, [0, 0, 0], 0.5))); rim(g, X + W - 150, bot - 44, X + W - 26, bot - 44, c);
    } else if (kind === 'wheel') {
      var rr = H * 0.3, wx = X + W * 0.4, wy = bot - rr - 6;
      ring(g, wx, wy, rr - 7, 14, S); ell(g, wx, wy, 16, 16, S);
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 + 0.3; line(g, wx, wy, wx + Math.cos(a) * (rr - 8), wy + Math.sin(a) * (rr - 8), 6, S); }
      ring(g, wx, wy, rr, 2, rgba(c, 0.7));
      rect(g, X + W - 84, bot - 80, 60, 80, S); rim(g, X + W - 84, bot - 80, X + W - 24, bot - 80, c); rect(g, X + W - 70, bot - 64, 10, 10, on ? glow : '#1a1b1e');
    } else if (kind === 'racks') {
      for (var q = 0; q < 2; q++) {
        var rx = X + 18 + q * (W / 2), rw = W / 2 - 36, rh = H * 0.72, ry = bot - rh;
        rect(g, rx, ry, 6, rh, S); rect(g, rx + rw - 6, ry, 6, rh, S);
        for (var sh2 = 0; sh2 < 3; sh2++) {
          var yy = ry + 20 + sh2 * (rh - 20) / 3;
          rect(g, rx, yy + 28, rw, 6, S);
          for (var lf = 0; lf < 4; lf++) ell(g, rx + 12 + lf * (rw - 24) / 3, yy + 20, 10, 9, on ? hexOf(mix([30, 90, 40], c, 0.35)) : '#1f2620');
          if (on) rect(g, rx + 4, yy, rw - 8, 3, rgba(c, 0.8));
        }
      }
    } else if (kind === 'bunks') {
      var n = Math.max(1, Math.floor(W / 128)), bh = H * 0.6;
      for (var b = 0; b < n; b++) {
        var bx = X + 14 + b * (W - 20) / n, bw = (W - 20) / n - 20, by = bot - bh;
        rect(g, bx, by, 6, bh, S); rect(g, bx + bw - 6, by, 6, bh, S);
        rect(g, bx, by + 30, bw, 14, S); rect(g, bx, bot - 36, bw, 14, S);
        rect(g, bx + 8, by + 22, bw - 16, 8, hexOf(mix(c, [0, 0, 0], 0.55))); rect(g, bx + 8, bot - 44, bw - 16, 8, hexOf(mix(c, [0, 0, 0], 0.55)));
        rim(g, bx, by, bx + bw, by, c);
      }
    } else {
      var th = H * 0.55;
      rect(g, X + 20, bot - th, 46, th, S); rim(g, X + 20, bot - th, X + 66, bot - th, c);
      for (var t2 = 0; t2 < 4; t2++) rect(g, X + 28, bot - th + 14 + t2 * 26, 30, 4, hexOf(mix(c, [0, 0, 0], 0.4)));
      rect(g, X + 84, bot - 52, W - 108, 12, S); rect(g, X + 90, bot - 40, 8, 40, S); rect(g, X + W - 38, bot - 40, 8, 40, S);
      if (on) rect(g, X + 100, bot - 56, 30, 4, glow);
    }
  }

  function drawFrames(g, base, f, x, Y) {
    var X = x * CW, k = kindAt(base, f, x); if (k === 'rock' || k === 'dig') return;
    var r = roomOf(base, f, x), kl = kindAt(base, f, x - 1), kr = kindAt(base, f, x + 1), rl = roomOf(base, f, x - 1), rr = roomOf(base, f, x + 1);
    var under = f > 0;
    if (under && kindAt(base, f - 1, x) === 'rock') { rect(g, X, Y, CW, 6, PAL.frame); rect(g, X, Y + 6, CW, 1, PAL.frameHi); }
    function side(left, kn, rn) {
      var wx = left ? X : X + CW - 4;
      if (kn === 'rock' || kn === 'dig') { rect(g, left ? X : X + CW - 6, Y, 6, IH, PAL.frame); rect(g, left ? X + 6 : X + CW - 7, Y, 1, IH, PAL.frameHi); return; }
      if (k === 'outside' && kn === 'outside') return;
      if (r && rn === r) return;
      if (!r && !rn && k === kn) return;
      rect(g, left ? X : X + CW - 2, Y + (f === 0 && (r || rn) ? 22 : 0), 2, IH - (f === 0 && (r || rn) ? 22 : 0), PAL.wall);
    }
    side(true, kl, rl); side(false, kr, rr);
  }
  function drawSlab(g, f, x, Y) { if (f === 0) return; var X = x * CW; rect(g, X, Y + IH, CW, 32, PAL.slab); rect(g, X, Y + IH, CW, 2, PAL.slabTop); }

  function drawOverviewCell(g, base, f, x, Y, k) {
    var X = x * CW;
    if (k === 'outside') { rect(g, X, Y, CW, IH, PAL.sky); rect(g, X, Y + IH, CW, 32, PAL.ground); return; }
    if (k === 'room') { var r = roomOf(base, f, x), L = lightFor(r.type); rect(g, X, Y + (f === 0 ? 40 : 0), CW, IH - (f === 0 ? 40 : 0), hexOf(mix(DARK, L.rgb, r.broken ? 0.12 : 0.45))); if (r.broken) rect(g, X + 12, Y + 50, 24, 24, PAL.warn); }
    else if (k === 'stairs') { rect(g, X, Y, CW, IH, PAL.shaft); line(g, X + 14, Y + IH, X + 114, Y, 10, '#2a2e35'); }
    else if (k === 'open') rect(g, X, Y, CW, IH, PAL.hall);
    else if (k === 'dig') rect(g, X + 30, Y + 30, CW - 60, IH - 60, '#5a4630');
    if (f > 0) rect(g, X, Y + IH, CW, 32, PAL.slab);
  }

  function bakeChunk(base, zi, row, col) {
    var z = ZOOMS[zi], s = z.s, wx0 = col * z.chunkW * CW, wy0 = SKY + row * z.chunkFloors * FH;
    var cv = document.createElement('canvas'); cv.width = z.chunkW * CW * s; cv.height = z.chunkFloors * FH * s;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    var RM = ART[zi].RM, f, x, ff, i;

    for (ff = 0; ff < z.chunkFloors; ff++) for (i = 0; i < z.chunkW; i++) {
      f = row * z.chunkFloors + ff; x = col * z.chunkW + i; var k = kindAt(base, f, x);
      if (k === 'rock' || k === 'dig') { var im = RM.rockAt(f, x); g.putImageData(new ImageData(new Uint8ClampedArray(im.d.buffer.slice(0)), im.w, im.h), i * CW * s, ff * FH * s); }
    }
    g.setTransform(s, 0, 0, s, -wx0 * s, -wy0 * s);
    for (ff = 0; ff < z.chunkFloors; ff++) for (i = 0; i < z.chunkW; i++) {
      f = row * z.chunkFloors + ff; x = col * z.chunkW + i; var Y = SKY + f * FH, kk = kindAt(base, f, x);
      if (kk === 'rock' || kk === 'dig') { rect(g, x * CW, Y, CW, FH, 'rgba(0,0,0,0.22)'); if (kk === 'dig' && zi > 0) drawDig(g, x, Y); continue; }
      if (zi === 0) { drawOverviewCell(g, base, f, x, Y, kk); continue; }
      if (kk === 'outside') drawOutside(g, x, Y);
      else if (kk === 'stairs') drawStairs(g, x, Y);
      else if (kk === 'open') drawHall(g, x, Y, f);
      else if (kk === 'room' && f === 0) { drawOutside(g, x, Y); }
      drawSlab(g, f, x, Y);
    }
    if (zi > 0) {

      base.rooms.forEach(function (r) {
        if (r.f < row * z.chunkFloors || r.f >= (row + 1) * z.chunkFloors) return;
        if ((r.x + r.w) * CW <= wx0 || r.x * CW >= wx0 + z.chunkW * CW) return;
        drawRoom(g, r, SKY + r.f * FH);
      });
      for (ff = 0; ff < z.chunkFloors; ff++) for (i = 0; i < z.chunkW; i++) { f = row * z.chunkFloors + ff; x = col * z.chunkW + i; drawFrames(g, base, f, x, SKY + f * FH); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { canvas: cv, sig: chunkSig(base, zi, row, col), bytes: cv.width * cv.height * 4, zoom: zi, release: function () { cv.width = 0; cv.height = 0; } };
  }

  var spriteCache = [new Map(), new Map(), new Map()], spriteBytes = [0, 0, 0];
  function spriteCanvas(zi, variant, anim, idx, facing, armed) {
    var m = spriteCache[zi], k = variant + '|' + anim + '|' + idx + '|' + facing + '|' + (armed ? 1 : 0), hit = m.get(k);
    if (hit) { m.delete(k); m.set(k, hit); return hit; }
    var SP = ART[zi].SP, im = SP.frame(variant, anim, idx, facing, armed), cv = document.createElement('canvas');
    cv.width = im.w; cv.height = im.h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.d.buffer.slice(0)), im.w, im.h), 0, 0);
    delete SP._cache[variant + '|' + anim + '|' + idx + '|' + facing + '|' + (armed ? 1 : 0)];
    m.set(k, cv); spriteBytes[zi] += im.w * im.h * 4;
    var cap = ZOOMS[zi].spriteCapMB * 1048576;
    while (spriteBytes[zi] > cap && m.size > 1) { var old = m.keys().next().value, oc = m.get(old); spriteBytes[zi] -= oc.width * oc.height * 4; oc.width = 0; m.delete(old); }
    return cv;
  }
  function freeSprites(keep) { for (var zi = 0; zi < 3; zi++) if (zi !== keep) { spriteCache[zi].forEach(function (c) { c.width = 0; }); spriteCache[zi].clear(); spriteBytes[zi] = 0; } }
  function spriteBytesAll() { return spriteBytes[0] + spriteBytes[1] + spriteBytes[2]; }

  function drawPeople(ctx, base, zi, toScreen, view, tMs) {
    var out = { people: 0, zombies: 0, freak: 0 }, z = ZOOMS[zi];
    var zx = {}; if (base.wave) base.zombies.forEach(function (q) { if (q.alive) (zx[q.f] = zx[q.f] || []).push(q.x); });
    base.people.forEach(function (p, idx) {
      if (!p.alive) return;
      var st = LF.personState(base, p, tMs), pt = toScreen(st.x, SKY + st.f * FH + IH);
      if (zi === 0) { if (pt[0] < -4 || pt[0] > view.w || pt[1] < -8 || pt[1] > view.h + 8) return; ctx.fillStyle = p.armed ? '#d8c890' : '#e8e0d0'; ctx.fillRect(pt[0] - 2, pt[1] - 8, 4, 7); out.people++; return; }
      var SP = ART[zi].SP, anim = st.anim, ms = st.ms, facing = st.facing, zc = Infinity;
      (zx[st.f] || []).forEach(function (qx) { zc = Math.min(zc, Math.abs(qx - p.x)); });
      if (LF.scared(st, { zombieCells: zc })) { anim = 'freak'; ms = tMs + p.id * 53; out.freak++; }
      var px = pt[0] - SP.CENTER_X, py = pt[1] - 10 * z.s - SP.FOOT_Y;
      if (px > view.w || py > view.h || px + SP.FRAME_W < 0 || py + SP.FRAME_H < 0) return;
      ctx.drawImage(spriteCanvas(zi, idx % SP.VARIANTS.length, anim, SP.frameIndex(anim, ms, st.dist), facing, p.armed), px, py); out.people++;
    });
    base.zombies.forEach(function (q) {
      if (!q.alive) return;
      var st = LF.zombieState(base, q, tMs), pt = toScreen(st.x, SKY + st.f * FH + IH);
      if (zi === 0) { if (pt[0] < -4 || pt[0] > view.w || pt[1] < -8 || pt[1] > view.h + 8) return; ctx.fillStyle = '#7e9a5e'; ctx.fillRect(pt[0] - 2, pt[1] - 8, 4, 7); out.zombies++; return; }
      var SP = ART[zi].SP, px = pt[0] - SP.CENTER_X, py = pt[1] - 10 * z.s - SP.FOOT_Y;
      if (px > view.w || py > view.h || px + SP.FRAME_W < 0 || py + SP.FRAME_H < 0) return;
      ctx.drawImage(spriteCanvas(zi, st.look || 'Z', 'zwalk', SP.frameIndex('zwalk', 0, st.dist), st.facing, false), px, py); out.zombies++;
    });
    return out;
  }
  window.DWLook = { ZOOMS: ZOOMS, LIGHT: LIGHT, PAL: PAL, bakeChunk: bakeChunk, chunkSig: chunkSig, drawPeople: drawPeople, freeSprites: freeSprites, spriteBytes: spriteBytes, spriteBytesAll: spriteBytesAll,
    BROKEN_PROBE: { x: 19, y: 19 }, skyColor: PAL.sky, _drawRoom: drawRoom, _drawProp: drawProp };
})();

