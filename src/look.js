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
    'entrance':       { hue: 340, rgb: [235, 70, 120], prop: 'gate' },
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
  function sigCell(base, f, x) { var c = base.cell(f, x), r = c.room ? roomOf(base, f, x) : null; return c.t[0] + (c.digging ? 'd' : '') + (c.cleared ? 'c' : '') + (r ? r.id + (r.broken ? 'B' : '') : ''); }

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
    var on = !r.broken, wallC = mix(DARK, L.rgb, on ? 0.1 : 0.03), lit = mix(L.rgb, [255, 255, 255], 0.35), bot = y0 + H - 12;
    var seed = r.f * 1009 + r.x * 31 + 7; function rh(a, b) { return hash(seed, a, b); }
    if (r.f === 0) { rect(g, X, Y + 22, W, 18, '#1b1d22'); rect(g, X, Y + 22, W, 3, '#30333a'); for (var rb = 0; rb < r.w * 4; rb++) rect(g, X + 6 + rb * 32, Y + 27, 2, 2, '#121317'); }
    rect(g, X, y0, W, H, hexOf(wallC));

    var PW = 64, split = y0 + Math.round(H * 0.56), np = Math.round(W / PW), q, pr, px, py, ph;
    for (q = 0; q < np; q++) for (pr = 0; pr < 2; pr++) {
      px = X + q * PW; py = pr ? split : y0; ph = pr ? bot - split : split - y0;
      var tv = (rh(q, pr) - 0.5) * 0.09;
      rect(g, px + 1, py + 1, PW - 2, ph - 2, hexOf(mix(wallC, tv > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(tv))));
      rect(g, px, py, PW, 2, 'rgba(0,0,0,0.55)'); rect(g, px, py, 2, ph, 'rgba(0,0,0,0.55)');
      rect(g, px + 2, py + 2, PW - 4, 1, 'rgba(255,255,255,0.05)'); rect(g, px + 2, py + 2, 1, ph - 4, 'rgba(255,255,255,0.04)');
      [[6, 7], [PW - 7, 7], [6, ph - 7], [PW - 7, ph - 7]].forEach(function (c) { ell(g, px + c[0], py + c[1], 1.7, 1.7, 'rgba(0,0,0,0.6)'); ell(g, px + c[0] - 0.5, py + c[1] - 0.6, 0.8, 0.8, 'rgba(255,255,255,0.12)'); });
      if (rh(q, pr + 7) < 0.4) { var dx = px + 12 + rh(q, pr + 8) * (PW - 24), dy = py + 10 + rh(q, pr + 9) * (ph - 20), drx = 5 + rh(q, pr + 10) * 7;
        ell(g, dx, dy, drx, drx * 0.6, 'rgba(0,0,0,0.2)'); g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; g.beginPath(); g.ellipse(dx + 1, dy + 1, drx, drx * 0.6, 0, 0.1, Math.PI * 0.9); g.stroke(); }
    }

    for (q = 0; q < np * 2; q++) if (rh(q, 21) < 0.55) { var gx = X + 4 + rh(q, 22) * (W - 8), gy = rh(q, 23) < 0.5 ? y0 + 2 : split + 2, gl = 16 + rh(q, 24) * 50, gw = 1.5 + rh(q, 25) * 2;
      poly(g, [gx - gw, gy, gx + gw, gy, gx + gw * 0.4, gy + gl, gx - gw * 0.4, gy + gl], rh(q, 26) < 0.3 ? 'rgba(96,58,30,0.22)' : 'rgba(0,0,0,0.2)'); }
    for (q = 0; q < r.w * 2; q++) { var sx2 = X + rh(q, 31) * W, sy2 = y0 + 20 + rh(q, 32) * (H - 50); ell(g, sx2, sy2, 6 + rh(q, 33) * 14, 4 + rh(q, 34) * 8, rh(q, 35) < 0.5 ? 'rgba(90,56,32,0.16)' : 'rgba(0,0,0,0.14)'); }
    var band = [X, bot]; for (q = 0; q <= W; q += 16) band.push(X + q, bot - 12 - rh(q, 41) * 18); band.push(X + W, bot); poly(g, band, 'rgba(0,0,0,0.22)');

    rect(g, X, y0 + 12, W, 9, '#16181c'); rect(g, X, y0 + 12, W, 1.5, rgba(L.rgb, on ? 0.25 : 0.06)); rect(g, X, y0 + 19, W, 2, 'rgba(0,0,0,0.5)');
    for (q = 48; q < W; q += 96) { rect(g, X + q - 3, y0 + 10, 6, 13, '#0e0f12'); rect(g, X + q - 1, y0 + 21, 2, 6, '#0e0f12'); }
    g.strokeStyle = '#08090a'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 8, y0 + 24); for (q = 1; q <= r.w; q++) g.quadraticCurveTo(X + (q - 0.5) * CW, y0 + 40 + rh(q, 51) * 14, X + q * CW - (q === r.w ? 8 : 0), y0 + 24); g.stroke();
    var cx3 = X + W - 18; rect(g, cx3, y0 + 21, 5, bot - y0 - 21, '#121418'); rect(g, cx3, y0 + 21, 1.2, bot - y0 - 21, 'rgba(255,255,255,0.06)');
    for (q = y0 + 50; q < bot - 10; q += 56) rect(g, cx3 - 2, q, 9, 4, '#0a0b0d');

    rect(g, X, bot, W, 12, hexOf(mix(wallC, [0, 0, 0], 0.35)));
    for (q = 0; q < W; q += 32) rect(g, X + q, bot, 1, 12, 'rgba(0,0,0,0.5)');
    rect(g, X + W * 0.2, bot + 3, W * 0.6, 4, 'rgba(255,255,255,0.035)');
    for (q = 0; q < r.w * 3; q++) rect(g, X + rh(q, 61) * (W - 20), bot + 2 + rh(q, 62) * 8, 6 + rh(q, 63) * 12, 1, 'rgba(255,255,255,0.06)');
    if (rh(0, 64) < 0.5) { var dg = X + 30 + rh(0, 65) * (W - 80); rect(g, dg, bot + 3, 22, 6, '#060607'); for (q = 0; q < 5; q++) rect(g, dg + 2 + q * 4, bot + 4, 2, 4, '#1a1b1e'); }

    var lamps = Math.max(1, Math.round(r.w / 2));
    for (var i = 0; i < lamps; i++) {
      var lx = X + W * (i + 0.5) / lamps, lw = W / lamps;
      if (on) {
        ell(g, lx, y0 + 26, lw * 0.3, 22, rgba(L.rgb, 0.07));
        poly(g, [lx - 14, y0 + 10, lx + 14, y0 + 10, lx + lw * 0.48, bot, lx - lw * 0.48, bot], rgba(L.rgb, 0.13));
        poly(g, [lx - 8, y0 + 10, lx + 8, y0 + 10, lx + lw * 0.26, bot, lx - lw * 0.26, bot], rgba(L.rgb, 0.05));
        ell(g, lx, bot, lw * 0.42, 7, rgba(L.rgb, 0.22));
        poly(g, [lx - 17, y0 + 2, lx + 17, y0 + 2, lx + 14, y0 + 10, lx - 14, y0 + 10], '#0c0d10'); rect(g, lx - 12, y0 + 6, 24, 4, hexOf(lit));
        for (q = -1; q <= 1; q++) rect(g, lx + q * 7 - 0.6, y0 + 5, 1.2, 6, 'rgba(0,0,0,0.6)');
      } else { poly(g, [lx - 17, y0 + 2, lx + 17, y0 + 2, lx + 14, y0 + 10, lx - 14, y0 + 10], '#0c0d10'); rect(g, lx - 12, y0 + 6, 24, 4, PAL.off); }
    }
    drawProp(g, L.prop, X, y0, W, H, on ? L.rgb : [60, 60, 60], on);
    drawSmallProps(g, L.prop, X, y0, W, H, on ? L.rgb : [60, 60, 60], on, rh);
    if (!on) {
      for (q = 0; q < 3; q++) ell(g, X + W * (0.25 + q * 0.25), y0 + 30 + rh(q, 71) * 30, 22, 14, 'rgba(0,0,0,0.25)');
      rect(g, X + 14, y0 + 14, 10, 10, PAL.warn); line(g, X + W - 40, y0 + 30, X + W - 28, y0 + 52, 2, '#d8d070'); line(g, X + W - 28, y0 + 52, X + W - 38, y0 + 60, 2, '#d8d070');
    }
  }

  function drawSmallProps(g, kind, X, Y, W, H, c, on, rh) {
    var S = '#0d0e11', bot = Y + H - 12, rimc = rgba(c, on ? 0.7 : 0.2), glow = on ? hexOf(mix(c, [255, 255, 255], 0.3)) : '#2a2b2e';
    function box(x, y, w, h, col) { rect(g, x, y, w, h, col || S); rect(g, x, y, w, 1.5, rimc); }
    if (kind === 'screens') {
      for (var k = 0; k < 2; k++) { var cx = X + 40 + k * (W - 100); rect(g, cx, bot - 34, 22, 4, S); rect(g, cx + 9, bot - 30, 4, 30, S); rect(g, cx, bot - 58, 4, 26, S); rect(g, cx, bot - 4, 22, 3, S); }
      box(X + W / 2 - 40, bot - 40, 10, 8); rect(g, X + W / 2 + 22, bot - 42, 16, 9, '#e6e0cc'); rect(g, X + W / 2 + 22, bot - 42, 16, 1, rimc);
      box(X + 10, Y + 40, 26, 34); for (k = 0; k < 4; k++) rect(g, X + 14, Y + 46 + k * 7, 18, 2, 'rgba(230,224,204,0.35)');
      box(X + W - 52, Y + 34, 26, 16); ell(g, X + W - 32, Y + 42, 2, 2, on ? '#6cff6c' : '#203020'); rect(g, X + W - 48, Y + 30, 1.5, 5, S);
    } else if (kind === 'cabinet') {
      var ix = X + 108; rect(g, ix, bot - 150, 3, 150, S); rect(g, ix - 12, bot - 4, 27, 4, S); rect(g, ix - 10, bot - 150, 22, 3, S);
      ell(g, ix + 8, bot - 132, 7, 11, rgba(c, on ? 0.45 : 0.15)); rect(g, ix + 7.5, bot - 121, 1, 40, 'rgba(200,220,220,0.35)');
      for (var b = 0; b < 4; b++) rect(g, X + 28 + b * 12, Y + 56 - (b % 2) * 4, 7, 12 + (b % 2) * 4, b === 1 ? rgba(c, 0.5) : '#2a3134');
      box(X + W - 70, Y + 40, 40, 52, '#1a1d1f'); for (b = 0; b < 5; b++) rect(g, X + W - 64, Y + 48 + b * 8, 28 - b * 3, 2, 'rgba(230,240,240,0.25)');
      box(X + W - 24, bot - 22, 14, 22);
    } else if (kind === 'wheel') {
      for (var gg = 0; gg < 2; gg++) { var gx = X + W - 66 + gg * 28, gy = Y + 60; ell(g, gx, gy, 11, 11, S); ell(g, gx, gy, 8, 8, on ? '#d8d4c0' : '#3a3a3a'); line(g, gx, gy, gx + Math.cos(-2.2 + rh(gg, 81) * 2) * 7, gy + Math.sin(-2.2 + rh(gg, 81) * 2) * 7, 1.5, '#b02020'); }
      for (var st = 0; st < 6; st++) poly(g, [X + W - 84 + st * 10, bot, X + W - 78 + st * 10, bot, X + W - 72 + st * 10, bot - 8, X + W - 78 + st * 10, bot - 8], st % 2 ? '#d6b030' : '#111');
      box(X + 20, bot - 34, 18, 34, '#2a1d12'); rect(g, X + 26, bot - 40, 6, 6, '#2a1d12'); box(X + 42, bot - 28, 16, 28, '#2a1d12');
      g.strokeStyle = '#08090a'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + W * 0.4, bot - 20); g.quadraticCurveTo(X + W * 0.6, bot + 4, X + W - 80, bot - 50); g.stroke();
    } else if (kind === 'racks') {
      ring(g, X + W / 2, bot - 14, 12, 4, S); ring(g, X + W / 2, bot - 14, 6, 3, S);
      poly(g, [X + W / 2 + 26, bot, X + W / 2 + 46, bot, X + W / 2 + 44, bot - 16, X + W / 2 + 28, bot - 16], S); line(g, X + W / 2 + 44, bot - 12, X + W / 2 + 56, bot - 22, 3, S);
      for (var tr = 0; tr < 3; tr++) { box(X + 12 + tr * 26, bot - 6, 22, 6); for (var sp = 0; sp < 3; sp++) ell(g, X + 17 + tr * 26 + sp * 6, bot - 8, 2.2, 2.6, on ? hexOf(mix([40, 110, 50], c, 0.3)) : '#1f2620'); }
    } else if (kind === 'bunks') {
      var n = Math.max(1, Math.floor(W / 128));
      for (var bb = 0; bb < n; bb++) { var bx = X + 14 + bb * (W - 20) / n, bw = (W - 20) / n - 20;
        box(bx + 10, bot - 14, bw * 0.4, 14, '#1d1a15');
        poly(g, [bx + bw - 26, bot - 92, bx + bw - 8, bot - 92, bx + bw - 6, bot - 66, bx + bw - 28, bot - 66], rgba(mix(c, [40, 40, 40], 0.6), 0.9)); rect(g, bx + bw - 18, bot - 96, 2, 4, S);
        rect(g, bx + bw * 0.55, bot - 6, 8, 6, S); rect(g, bx + bw * 0.55 + 9, bot - 6, 8, 6, S); }
      box(X + W / 2 - 18, Y + 30, 36, 26, '#1d2024'); rect(g, X + W / 2 - 12, Y + 36, 24, 3, rgba(c, 0.4));
    } else {
      box(X + 104, bot - 66, 30, 14, '#3a1f18'); rect(g, X + 112, bot - 70, 14, 4, S);
      box(X + W - 46, bot - 30, 30, 30, '#2b2216'); box(X + W - 40, bot - 54, 22, 24, '#2b2216'); line(g, X + W - 46, bot - 30, X + W - 16, bot, 1, 'rgba(0,0,0,0.5)');
      for (var tl = 0; tl < 3; tl++) { var tx = X + 100 + tl * 18; rect(g, tx, Y + 40, 3, 26, S); ell(g, tx + 1.5, Y + 40, 5, 4, S); }
    }
  }
  function rim(g, x0, y0, x1, y1, c) { line(g, x0, y0, x1, y1, 2, rgba(c, 0.75)); }
  function drawProp(g, kind, X, Y, W, H, c, on) {
    var S = PAL.sil, bot = Y + H - 12, glow = hexOf(mix(c, [255, 255, 255], 0.2));
    if (kind === 'screens') {
      var sx = X + 24, sw = W - 48, sh = H * 0.48, sy = bot - 40 - sh;
      rect(g, sx, sy, sw, sh, S); rim(g, sx, sy, sx + sw, sy, c);
      for (var j = 0; j < 2; j++) for (var i = 0; i < 3; i++) {
        var scx = sx + 10 + i * (sw - 20) / 3, scy = sy + 10 + j * (sh - 14) / 2, scw = (sw - 20) / 3 - 8, sch = (sh - 14) / 2 - 8;
        rect(g, scx, scy, scw, sch, on ? rgba(c, 0.55) : '#1a1b1e');
        if (!on) continue;
        for (var ln = 0; ln < sch; ln += 4) rect(g, scx, scy + ln, scw, 1, 'rgba(0,0,0,0.12)');
        var k2 = (i + j * 3) % 3, lc = hexOf(mix(c, [255, 255, 255], 0.55));
        if (k2 === 0) { g.strokeStyle = lc; g.lineWidth = 1.5; g.beginPath(); for (var gx2 = 0; gx2 <= scw - 8; gx2 += 6) g.lineTo(scx + 4 + gx2, scy + sch * 0.6 - Math.sin(gx2 * 0.35 + i) * sch * 0.22); g.stroke(); }
        else if (k2 === 1) { for (var bl = 0; bl < 5; bl++) rect(g, scx + 5 + bl * (scw - 10) / 5, scy + sch - 4 - (8 + (bl * 7 + j * 5) % (sch - 14)), (scw - 10) / 5 - 3, 8 + (bl * 7 + j * 5) % (sch - 14), rgba([255, 255, 255], 0.22)); }
        else { for (var tl2 = 0; tl2 < 4; tl2++) rect(g, scx + 5, scy + 6 + tl2 * 7, scw * (0.4 + ((tl2 * 13 + i) % 5) / 10), 2, rgba([255, 255, 255], 0.3)); }
        poly(g, [scx + scw * 0.55, scy, scx + scw * 0.75, scy, scx + scw * 0.35, scy + sch, scx + scw * 0.15, scy + sch], 'rgba(255,255,255,0.05)');
      }
      poly(g, [X + W / 2 - 70, bot - 30, X + W / 2 + 70, bot - 30, X + W / 2 + 56, bot - 18, X + W / 2 - 56, bot - 18], S); rect(g, X + W / 2 - 8, bot - 18, 16, 18, S);
      if (on) rect(g, X + W / 2 - 50, bot - 33, 100, 3, glow);
    } else if (kind === 'cabinet') {
      var ch = H * 0.62, cx = X + 22, cy = bot - ch;
      rect(g, cx, cy, 64, ch, S); rim(g, cx, cy, cx + 64, cy, c);
      rect(g, cx + 26, cy + 26, 12, 36, PAL.warn); rect(g, cx + 14, cy + 38, 36, 12, PAL.warn);
      rect(g, cx + 31, cy + 76, 2, ch - 84, 'rgba(0,0,0,0.6)'); rect(g, cx + 24, cy + ch * 0.55, 3, 14, rgba(c, 0.5)); rect(g, cx + 37, cy + ch * 0.55, 3, 14, rgba(c, 0.5));
      rect(g, cx + 2, cy + 10, 3, 8, '#22262a'); rect(g, cx + 2, cy + ch - 18, 3, 8, '#22262a');
      rect(g, X + W - 150, bot - 44, 124, 16, S); rect(g, X + W - 150, bot - 28, 8, 28, S); rect(g, X + W - 34, bot - 28, 8, 28, S);
      rect(g, X + W - 146, bot - 54, 34, 12, hexOf(mix(c, [0, 0, 0], 0.5))); rim(g, X + W - 150, bot - 44, X + W - 26, bot - 44, c);
    } else if (kind === 'wheel') {
      var rr = H * 0.3, wx = X + W * 0.4, wy = bot - rr - 6;
      ring(g, wx, wy, rr - 7, 14, S); ell(g, wx, wy, 16, 16, S);
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 + 0.3; line(g, wx, wy, wx + Math.cos(a) * (rr - 8), wy + Math.sin(a) * (rr - 8), 6, S); }
      ring(g, wx, wy, rr, 2, rgba(c, 0.7));
      for (var bt = 0; bt < 12; bt++) { var ba = bt * Math.PI / 6; ell(g, wx + Math.cos(ba) * (rr - 7), wy + Math.sin(ba) * (rr - 7), 2, 2, rgba(c, 0.35)); }
      for (bt = 0; bt < 5; bt++) { var hb = bt * Math.PI * 0.4; ell(g, wx + Math.cos(hb) * 9, wy + Math.sin(hb) * 9, 1.6, 1.6, rgba(c, 0.4)); }
      rect(g, wx - 6, wy + rr - 2, 12, bot - (wy + rr - 2), PAL.sil);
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
    } else if (kind === 'gate') {
      var dw = Math.min(64, W - 40), dx = X + 14, dh = H * 0.78;
      rect(g, dx - 6, bot - dh - 6, dw + 12, dh + 6, S); rect(g, dx, bot - dh, dw, dh, '#0a0b0d'); rim(g, dx - 6, bot - dh - 6, dx + dw + 6, bot - dh - 6, c);
      for (var bd = 0; bd < 4; bd++) { var by = bot - dh + 14 + bd * (dh - 28) / 3; poly(g, [dx - 8, by + (bd % 2 ? 6 : 0), dx + dw + 8, by + (bd % 2 ? 0 : 6), dx + dw + 8, by + 12 + (bd % 2 ? 0 : 6), dx - 8, by + 12 + (bd % 2 ? 6 : 0)], '#3a2e22'); rect(g, dx - 4, by + 4, 3, 3, '#8a8478'); rect(g, dx + dw + 1, by + 4, 3, 3, '#8a8478'); }
      if (on) rect(g, dx + dw + 10, bot - dh, 6, 10, glow);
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

  function bakeChunk(base, zi, row, col, rocks) {
    var z = ZOOMS[zi], s = z.s, wx0 = col * z.chunkW * CW, wy0 = SKY + row * z.chunkFloors * FH;
    var cv = document.createElement('canvas'); cv.width = z.chunkW * CW * s; cv.height = z.chunkFloors * FH * s;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    var RM = ART[zi].RM, f, x, ff, i;

    for (ff = 0; ff < z.chunkFloors; ff++) for (i = 0; i < z.chunkW; i++) {
      f = row * z.chunkFloors + ff; x = col * z.chunkW + i; var k = kindAt(base, f, x);
      if (k === 'rock' || k === 'dig') { var rk = rocks && rocks[f + ',' + x], im = rk || RM.rockAt(f, x); g.putImageData(new ImageData(rk ? rk.d : new Uint8ClampedArray(im.d.buffer.slice(0)), im.w, im.h), i * CW * s, ff * FH * s); if (rk) rocks[f + ',' + x] = null;   }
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

    var r4wait = window.DWRoomArtR4 && window.DWRoomArtR4Atlas ? window.DWRoomArtR4.bakeInto(g, base, zi, wx0, wy0, z.chunkW * CW, z.chunkFloors * FH, { cellPx: CW, floorPx: FH, skyPx: SKY }) : [];
    return { canvas: cv, sig: chunkSig(base, zi, row, col), bytes: cv.width * cv.height * 4, zoom: zi, r4wait: r4wait.length ? r4wait : null, release: function () { cv.width = 0; cv.height = 0; } };
  }

  var BG = { async: false, ok: false, err: null, workers: [], busy: [], queue: [], cb: {}, nextId: 1, gen: 1, done: 0, workMs: 0 };
  function makeWorkers() {
    if (BG.workers.length || BG.err) return BG.ok;
    try {
      var src = 'var F={R:(' + window.DWRasterFor.toString() + '),S:(' + window.DWSpritesFor.toString() + '),M:(' + window.DWRoomsFor.toString() + ')},I={};' +
        'function inst(a){if(!I[a]){var R=F.R(a);I[a]={R:R,S:a>1?F.S(R):null,M:F.M(R)};}return I[a];}' +
        'onmessage=function(e){var m=e.data,k=inst(m.art),im,t0=Date.now();' +
        'if(m.kind==="rock")im=k.M.rockAt(m.f,m.x);else{im=k.S.frame(m.v,m.anim,m.i,m.facing,m.armed);for(var q in k.S._cache)delete k.S._cache[q];}' +
        'var b=im.d.buffer.slice(0);postMessage({id:m.id,w:im.w,h:im.h,buf:b,ms:Date.now()-t0},[b]);};';
      var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), n = Math.max(2, Math.min(3, (navigator.hardwareConcurrency || 4) - 1));
      for (var i = 0; i < n; i++) (function (i) {
        var w = new Worker(url);
        w.onmessage = function (e) { var d = e.data, job = BG.busy[i]; BG.busy[i] = null; BG.done++; BG.workMs += d.ms; if (job && !job.dead && job.done) job.done(d); pump(); };
        w.onerror = function (ev) { BG.err = String(ev.message || ev); BG.busy[i] = null; };
        BG.workers.push(w); BG.busy.push(null);
      })(i);
      BG.ok = true;
    } catch (e) { BG.ok = false; BG.err = String(e); }
    return BG.ok;
  }
  function bgRequest(job) { BG.queue.push(job); pump(); }
  function pump() {
    for (var i = 0; i < BG.workers.length; i++) {
      if (BG.busy[i]) continue;
      BG.queue = BG.queue.filter(function (j) { return !j.dead; });
      if (!BG.queue.length) return;
      var best = 0; for (var q = 1; q < BG.queue.length; q++) if (BG.queue[q].pri < BG.queue[best].pri) best = q;
      var job = BG.queue.splice(best, 1)[0]; job.msg.id = BG.nextId++; BG.busy[i] = job; BG.workers[i].postMessage(job.msg);
    }
  }
  function setAsync(on) { BG.async = !!on && makeWorkers(); return BG.async; }

  function ZCache(zi, getBase) { this.zi = zi; this.getBase = getBase; this.loaded = new Map(); this.pending = new Map(); this.paintQ = []; this.loads = 0; this.unloads = 0; }
  ZCache.prototype.textureBytes = function () { var b = 0; this.loaded.forEach(function (p) { b += p.bytes; }); this.pending.forEach(function (j) { b += j.rockBytes; }); return b; };
  ZCache.prototype.invalidate = function (k) { var p = this.loaded.get(k); if (p) { p.release(); this.loaded.delete(k); this.unloads++; } };
  ZCache.prototype.cancel = function (k) { var j = this.pending.get(k); if (j) { j.dead = true; j.reqs.forEach(function (r) { r.dead = true; }); this.pending.delete(k); } };
  ZCache.prototype.clear = function () { var self = this; Array.from(this.loaded.keys()).forEach(function (k) { self.invalidate(k); }); Array.from(this.pending.keys()).forEach(function (k) { self.cancel(k); }); this.paintQ = []; };
  ZCache.prototype.sync = function (wanted, onScreen) {
    var want = new Set(wanted), self = this, base = this.getBase(), zi = this.zi;
    Array.from(this.loaded.keys()).forEach(function (k) { if (!want.has(k)) self.invalidate(k); });
    Array.from(this.pending.keys()).forEach(function (k) { if (!want.has(k)) self.cancel(k); });
    wanted.forEach(function (k) {
      var p = k.split(':'), row = +p[0], col = +p[1], pic = self.loaded.get(k), pj = self.pending.get(k), sig = chunkSig(base, zi, row, col);
      var pri = onScreen && onScreen.has(k) ? 0 : 2;
      if (pj) { pj.pri = pri; pj.reqs.forEach(function (r) { r.pri = pri; }); }
      if (pic && pic.sig === sig && !(pic.r4wait && window.DWRoomArtR4.bakeReady(zi, pic.r4wait))) { if (pj) self.cancel(k); return; }
      if (pj && pj.sig === sig) return;
      if (pj) self.cancel(k);
      self.start(k, row, col, sig, base, pri);
    });
  };
  ZCache.prototype.start = function (k, row, col, sig, base, pri) {
    var self = this, zi = this.zi, z = ZOOMS[zi];
    if (!BG.async) { var np = bakeChunk(base, zi, row, col); this.invalidate(k); this.loaded.set(k, np); this.loads++; return; }
    var job = { k: k, row: row, col: col, sig: sig, pri: pri, rocks: {}, need: 0, rockBytes: 0, dead: false, reqs: [] };
    for (var ff = 0; ff < z.chunkFloors; ff++) for (var i = 0; i < z.chunkW; i++) {
      var f = row * z.chunkFloors + ff, x = col * z.chunkW + i, kd = kindAt(base, f, x);
      if (kd !== 'rock' && kd !== 'dig') continue;
      job.need++;
      (function (f, x) {
        var r = { pri: pri, msg: { kind: 'rock', art: z.art, f: f, x: x } };
        r.done = function (d) { if (job.dead) return; job.rocks[f + ',' + x] = { w: d.w, h: d.h, d: new Uint8ClampedArray(d.buf) }; job.rockBytes += d.buf.byteLength; if (--job.need === 0) self.paintQ.push(job); };
        job.reqs.push(r); bgRequest(r);
      })(f, x);
    }
    this.pending.set(k, job);
    if (job.need === 0) this.paintQ.push(job);
  };

  ZCache.prototype.paint = function (budgetMs) {
    var t0 = performance.now(), n = 0, base = this.getBase(), self = this;
    this.paintQ = this.paintQ.filter(function (j) { return !j.dead && self.pending.get(j.k) === j; });
    this.paintQ.sort(function (a, b) { return a.pri - b.pri; });
    while (this.paintQ.length && (n === 0 || performance.now() - t0 < budgetMs)) {
      var j = this.paintQ.shift(), np = bakeChunk(base, this.zi, j.row, j.col, j.rocks);
      np.canvas.getContext('2d').getImageData(0, 0, 1, 1);
      this.invalidate(j.k); this.loaded.set(j.k, np); this.pending.delete(j.k); this.loads++; n++;
    }
    return n;
  };
  ZCache.prototype.busy = function () { return this.pending.size > 0; };

  var spriteCache = [new Map(), new Map(), new Map()], spriteBytes = [0, 0, 0];
  function spriteInsert(zi, k, cv) {
    var m = spriteCache[zi]; m.set(k, cv); spriteBytes[zi] += cv.width * cv.height * 4;
    var cap = ZOOMS[zi].spriteCapMB * 1048576;
    while (spriteBytes[zi] > cap && m.size > 1) { var old = m.keys().next().value, oc = m.get(old); spriteBytes[zi] -= oc.width * oc.height * 4; oc.width = 0; m.delete(old); }
  }
  var spritePending = [new Map(), new Map(), new Map()], spriteFallbacks = 0;
  function spriteCanvas(zi, variant, anim, idx, facing, armed) {
    var wk = armed || 0, m = spriteCache[zi], k = variant + '|' + anim + '|' + idx + '|' + facing + '|' + wk, hit = m.get(k);
    if (hit) { m.delete(k); m.set(k, hit); return hit; }
    if (BG.async) {
      if (!spritePending[zi].has(k)) {
        var job = { pri: 1, zi: zi, msg: { kind: 'sprite', art: ZOOMS[zi].art, v: variant, anim: anim, i: idx, facing: facing, armed: wk } };
        job.done = function (r) { spritePending[zi].delete(k); if (BG.gen !== job.gen) return; var cv2 = document.createElement('canvas'); cv2.width = r.w; cv2.height = r.h; cv2.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.buf), r.w, r.h), 0, 0); spriteInsert(zi, k, cv2); };
        job.gen = BG.gen; spritePending[zi].set(k, job); bgRequest(job);
      }
      spriteFallbacks++;
      var pre = variant + '|' + anim + '|', alt = null;
      m.forEach(function (c, kk) { if (!alt && kk.indexOf(pre) === 0 && kk.slice(-(('|' + facing + '|' + wk).length)) === '|' + facing + '|' + wk) alt = c; });
      if (!alt) m.forEach(function (c, kk) { if (!alt && kk.indexOf(variant + '|') === 0) alt = c; });
      return alt;
    }
    var SP = ART[zi].SP, im = SP.frame(variant, anim, idx, facing, armed), cv = document.createElement('canvas');
    cv.width = im.w; cv.height = im.h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.d.buffer.slice(0)), im.w, im.h), 0, 0);
    delete SP._cache[variant + '|' + anim + '|' + idx + '|' + facing + '|' + wk];
    spriteInsert(zi, k, cv);
    return cv;
  }
  function freeSprites(keep) { for (var zi = 0; zi < 3; zi++) if (zi !== keep) { spriteCache[zi].forEach(function (c) { c.width = 0; }); spriteCache[zi].clear(); spriteBytes[zi] = 0; spritePending[zi].forEach(function (j) { j.dead = true; }); spritePending[zi].clear(); } }
  function spriteBytesAll() { return spriteBytes[0] + spriteBytes[1] + spriteBytes[2]; }

  function weaponOf(p) { return p.weapons && p.weapons.length ? p.weapons[0] : null; }

  var R4_FEET_UP = 0.375 * 64;
  function drawPeople(ctx, base, zi, toScreen, view, tMs) {
    spriteFallbacks = 0;
    var out = { people: 0, zombies: 0, freak: 0, weapons: [], r4: 0, r4wait: 0 }, z = ZOOMS[zi], R4 = window.DWRoomArtR4 && window.DWRoomArtR4Atlas ? window.DWRoomArtR4 : null;
    var zx = {}; if (base.wave) base.zombies.forEach(function (q) { if (q.alive) (zx[q.f] = zx[q.f] || []).push(q.x); });
    var feet = R4 ? Math.round(R4_FEET_UP * z.s) : 0, padX = 140 * z.s, padY = 160 * z.s;
    base.people.forEach(function (p, idx) {
      if (!p.alive) return;
      var st = LF.personState(base, p, tMs), pt = toScreen(st.x, SKY + (st.fy != null ? st.fy : st.f) * FH + IH);
      var wpn = weaponOf(p), anim = st.anim, ms = st.ms, facing = st.facing, zc = Infinity;
      (zx[st.f] || []).forEach(function (qx) { zc = Math.min(zc, Math.abs(qx - p.x)); });
      if (R4) {
        if (pt[0] < -padX || pt[0] > view.w + padX || pt[1] < -padY || pt[1] > view.h + padY) return;
        if (LF.scared(st, { zombieCells: zc })) { anim = 'freak'; ms = tMs + p.id * 53; out.freak++; }
        var role = R4.roleOf(p), fi = R4.frameOf(role, anim, ms, st.dist, zi);
        if (R4.person(ctx, zi, role, anim, fi, facing, pt[0], pt[1] - feet, wpn)) out.r4++; else out.r4wait++;
        out.people++; out.weapons.push([p.id, wpn || 0]); return;
      }
      if (zi === 0) { if (pt[0] < -4 || pt[0] > view.w || pt[1] < -8 || pt[1] > view.h + 8) return; ctx.fillStyle = p.armed ? '#d8c890' : '#e8e0d0'; ctx.fillRect(pt[0] - 2, pt[1] - 8, 4, 7);
        if (wpn) { ctx.fillStyle = '#3a3d42'; if (wpn === 'rifle') ctx.fillRect(pt[0] + 2, pt[1] - 10, 1, 7); else ctx.fillRect(pt[0] + 2, pt[1] - 5, 2, 1); }
        out.people++; out.weapons.push([p.id, wpn || 0]); return; }
      var SP = ART[zi].SP;
      if (LF.scared(st, { zombieCells: zc })) { anim = 'freak'; ms = tMs + p.id * 53; out.freak++; }
      var px = pt[0] - SP.CENTER_X, py = pt[1] - 10 * z.s - SP.FOOT_Y;
      if (px > view.w || py > view.h || px + SP.FRAME_W < 0 || py + SP.FRAME_H < 0) return;
      var spc = spriteCanvas(zi, idx % SP.VARIANTS.length, anim, SP.frameIndex(anim, ms, st.dist), facing, wpn); if (spc) ctx.drawImage(spc, px, py); out.people++; out.weapons.push([p.id, wpn || 0]);
    });
    base.zombies.forEach(function (q) {
      if (!q.alive) return;
      var st = LF.zombieState(base, q, tMs), pt = toScreen(st.x, SKY + st.f * FH + IH);
      if (R4) {
        if (pt[0] < -padX || pt[0] > view.w + padX || pt[1] < -padY || pt[1] > view.h + padY) return;
        var zr = R4.zombieRole(st.look), zf = R4.frameOf(zr, 'zwalk', 0, st.dist, zi);
        if (R4.person(ctx, zi, zr, 'zwalk', zf, st.facing, pt[0], pt[1] - feet, null)) out.r4++; else out.r4wait++;
        out.zombies++; return;
      }
      if (zi === 0) { if (pt[0] < -4 || pt[0] > view.w || pt[1] < -8 || pt[1] > view.h + 8) return; ctx.fillStyle = '#7e9a5e'; ctx.fillRect(pt[0] - 2, pt[1] - 8, 4, 7); out.zombies++; return; }
      var SP = ART[zi].SP, px = pt[0] - SP.CENTER_X, py = pt[1] - 10 * z.s - SP.FOOT_Y;
      if (px > view.w || py > view.h || px + SP.FRAME_W < 0 || py + SP.FRAME_H < 0) return;
      var zc2 = spriteCanvas(zi, st.look || 'Z', 'zwalk', SP.frameIndex('zwalk', 0, st.dist), st.facing, false); if (zc2) ctx.drawImage(zc2, px, py); out.zombies++;
    });
    out.spriteFallbacks = spriteFallbacks; return out;
  }
  window.DWLook = { ZCache: ZCache, setAsync: setAsync, get async() { return BG.async; }, BG: BG, get spritesPending() { return spritePending[0].size + spritePending[1].size + spritePending[2].size; }, ZOOMS: ZOOMS, LIGHT: LIGHT, PAL: PAL, bakeChunk: bakeChunk, chunkSig: chunkSig, weaponOf: weaponOf, drawPeople: drawPeople, freeSprites: freeSprites, spriteBytes: spriteBytes, spriteBytesAll: spriteBytesAll,
    BROKEN_PROBE: { x: 19, y: 19 }, skyColor: PAL.sky, _drawRoom: drawRoom, _drawProp: drawProp };
})();

