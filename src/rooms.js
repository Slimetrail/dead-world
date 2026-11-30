(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./raster.js')); module.exports.For = factory; }
  else { root.DWRooms = factory(root.DWRaster); root.DWRoomsFor = factory; }
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  var A = 2;
  var CELL = 64, INNER = 128, SLAB = 16, H = INNER + SLAB;
  var SIDE = 6, CEIL = 4, FLOOR = 10;
  var OUT = [38, 32, 30];
  function T(rm, t) { return R.tone(rm, t); }

  function g(x, y, s, k) { var SC = R.SC; k = k == null ? 0.9 : k; return ((R.vnoise(SC.fx * 0.3 + s * 3.1, SC.fy * 0.3, s) - 0.5) * 1.1 + (R.vnoise(SC.fx * 1.3, SC.fy * 1.3 + s, s + 1) - 0.5) * 0.5 + R.fine(s) * 0.35) * k; }
  function EDGE(rm) { var c = rm[0]; return [c[0] * 0.62, c[1] * 0.62, c[2] * 0.62]; }
  var RM = {}; function ramp(h) { return RM[h] || (RM[h] = R.ramp(h)); }

  var MAT = {
    concrete: function (base, s) { var rm = ramp(base); return function (x, y) { var t = 2 + (g(x, y, s, 1.1) + g(x >> 2, y >> 2, s + 1, 0.8)); if (R.hash(x >> 3, y >> 4, s + 2) < 0.08 && R.hash(x, y, s + 3) < 0.5) t--; return T(rm, t); }; },
    steel: function (base, s) { var rm = ramp(base); return function (x, y) {
      var px = x % 24, py = y % 20, t = 2 + (g(x, y, s, 0.6));
      if (px === 0 || py === 0) t = 0; else if (px === 1 || py === 1) t = 3;
      if ((px === 3 || px === 21) && (py === 3 || py === 17)) t = 4; if ((px === 4 || px === 22) && (py === 4 || py === 18)) t = 1;
      if (R.hash(x >> 1, y >> 3, s + 5) < 0.04) t = Math.max(0, t - 1); return T(rm, t); }; },
    tiles: function (base, s) { var rm = ramp(base), back = ramp(0x5a5650); return function (x, y) {
      var tx = x >> 3, ty = y >> 3, px = x & 7, py = y & 7;
      if (R.hash(tx, ty, s) < 0.07) return T(back, 2 + (g(x, y, s, 1)));
      if (px === 0 || py === 0) return T(ramp(0x7a766c), 1);
      var t = px === 1 || py === 1 ? 3 : 2; if (px === 7 || py === 7) t = 1;
      if (R.hash(tx, ty, s + 9) < 0.12 && px + py === 7) t = 0;
      if (R.hash(tx >> 1, ty >> 1, s + 11) < 0.25 && R.hash(x, y, s + 12) < 0.3) t = Math.max(0, t - 1);
      if (R.hash(x >> 2, y >> 3, s + 4) < 0.05) t--; return T(rm, t); }; },
    planks: function (base, s) { var rm = ramp(base); return function (x, y) {
      var row = (y / 9) | 0, off = (row * 23) % 40, px = (x + off) % 40, py = y % 9, t = 2 + (g(x >> 2, y, s + row, 0.9));
      if (py === 0) t = 0; else if (py === 1) t = 3; if (px === 0) t = 0;
      if (px === 3 && (py === 3 || py === 6)) t = 1;
      var kn = R.hash(row, (x + off) / 13 | 0, s + 2); if (kn < 0.08 && Math.abs(((x + off) % 13) - 6) < 2 && Math.abs(py - 4) < 2) t = 1;
      return T(rm, t); }; },
    corrugated: function (base, s) { var rm = ramp(base), rust = ramp(0x8a4a24); return function (x, y) {
      var r = x % 6, t = r === 0 ? 3 : r === 1 ? 4 : r === 2 ? 3 : r === 3 ? 2 : r === 4 ? 1 : 1;
      if (y % 42 === 0) t = 0; if (y % 42 === 1) t = 3;
      var streak = R.hash(x >> 1, 0, s) < 0.18 && R.hash(x >> 1, y >> 4, s + 1) < 0.6 && y % 42 > 4;
      return streak ? T(rust, t - 1 + (g(x, y, s + 3, 0.8))) : T(rm, t + (g(x, y, s, 0.5))); }; },
    plywood: function (base, s) { var rm = ramp(base); return function (x, y) {
      var t = 2 + Math.round(Math.sin(y * 0.9 + Math.sin(x * 0.08 + (x >> 5)) * 3) * 0.6 + g(x, y, s, 0.5)); if (x % 32 === 0) t = 0; if (x % 32 === 1) t = 3; return T(rm, t); }; },
    earth: function (base, s) { var rm = ramp(base); return function (x, y) {
      var t = 2 + (g(x, y, s, 1) + g(x >> 2, y >> 2, s + 1, 1)); if (R.hash(x >> 2, y >> 1, s + 5) < 0.03) t = 4; return T(rm, t); }; },
    grate: function (base, s) { var rm = ramp(base); return function (x, y) { var t = ((x & 3) === 0 || (y & 1) === 0) ? 1 : 3; return T(rm, t); }; }
  };

  function box(L, x, y, w, h, base, top, opts) {
    opts = opts || {}; var rm = ramp(base), s = opts.seed || 3, ec = EDGE(rm), gr = opts.grain == null ? 0.7 : opts.grain; top = top == null ? 3 : top;
    var x0 = x, y0 = y - top, x1 = x + w, y1 = y - top + h;
    L.each(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, function (fx, fy, xi, yi) {
      if (fx < x0 - 0.5 || fy < y0 - 0.5 || fx >= x1 + 0.5 || fy >= y1 + 0.5) return null;
      if (fx < x0 || fy < y0 || fx >= x1 || fy >= y1) return ec;
      var u = (fx - x0) / w, j = fy - y0, t;
      if (j < top) t = 3.4 - (j / Math.max(1, top)) * 0.6 + (j < 0.5 ? 0.6 : 0);
      else t = 2.7 - u * 1.2 - ((j - top) / Math.max(1, h - top)) * 0.35;
      if (Math.abs(j - top) < 0.5) t = 1.1;
      if (u < 0.5 / w) t += 0.4;
      t += g(xi, yi, s, gr);
      var c = T(rm, t); if (opts.fill) c = opts.fill(xi - x, yi - y0 - top, c, t) || c;
      return c;
    });
  }
  function blob(L, cx, cy, rx, ry, base, bias, s) { var rm = ramp(base), ec = EDGE(rm); R.ellipse(L, cx, cy, rx + 0.5, ry + 0.5, function () { return ec; }); R.ellipse(L, cx, cy, rx, ry, function (x, y, nx, ny) { return T(rm, R.toneFor(nx, ny, g(x, y, s || 1, 0.6), bias || 0)); }); }
  function rod(L, x0, y0, x1, y1, r, base, bias) { var rm = ramp(base), ec = EDGE(rm); R.capsule(L, x0, y0, x1, y1, r + 0.45, function () { return ec; }); R.capsule(L, x0, y0, x1, y1, r, function (x, y, nx, ny) { return T(rm, R.toneFor(nx, ny, 0, bias || 0)); }); }
  function glow(img, cx, cy, r, col, strength) { R.glow(img, cx, cy, r, col, strength); }

  function shell(W, wallFn, floorFn, sideBase, seed) {
    var img = new R.Img(W, H, R.SS), rs = ramp(sideBase), F = INNER - FLOOR;
    img.each(0, 0, W, INNER - 1e-6, function (fx, fy, x, y) {
      if (fy >= INNER) return null;
      var c, ao = 0;
      if (fy < CEIL && fx >= fy * SIDE / CEIL && fx < W - fy * SIDE / CEIL) c = T(rs, 0.3 + fy / CEIL * 0.4 + g(x, y, seed + 2, 0.3));
      else if (fy >= F && fx >= SIDE * (INNER - fy) / FLOOR && fx < W - SIDE * (INNER - fy) / FLOOR) c = floorFn(x, y, (fy - F) / FLOOR);
      else if (fx < SIDE) c = T(rs, 0.9 + fx / SIDE * 0.5 + g(x, y, seed, 0.6));
      else if (fx >= W - SIDE) c = T(rs, 3.2 - (fx - (W - SIDE)) / SIDE * 0.4 + g(x, y, seed, 0.6));
      else {
        c = wallFn(x, y);

        var dF = F - fy, dC = fy - CEIL, dL = fx - SIDE, dR = (W - SIDE) - fx;
        ao = Math.max(0, 1 - dF / 5) * 0.32 + Math.max(0, 1 - dC / 6) * 0.30 + Math.max(0, 1 - dL / 8) * 0.30 + Math.max(0, 1 - dR / 4) * 0.08;
        ao = Math.min(0.6, ao); c = [c[0] * (1 - ao), c[1] * (1 - ao), c[2] * (1 - ao)];
      }
      if (fx < 0.5 || fx >= W - 0.5) c = OUT;
      return c;
    });
    slab(img, W, seed);
    return img;
  }
  function slab(img, W, seed) {
    var rm = ramp(0x6a665e);
    img.each(0, INNER, W, H - 1e-6, function (fx, fy, x, y) {
      var j = fy - INNER, t = j < 0.5 ? 3.9 : j < 1.5 ? 3.1 : j >= SLAB - 2 ? 0.6 + (SLAB - j) * 0.3 : 2.2 - j / SLAB * 0.5;
      t += g(x, y, seed + 70, 0.9);
      var cr = R.vnoise(fx * 0.12, 0, seed + 71); if (j > 2 && j < 13 && cr > 0.62 && Math.abs((fx * 0.37 + j * 0.9 + cr * 9) % 7 - 3.5) < 0.22) t = 0.5;
      return T(rm, t);
    });
  }
  function withObjects(img, drawFn) {
    var L = new R.Img(img.w, img.h, R.SS); drawFn(L);
    R.castShadow(img, L, 0, 0, 3, 2, 170); R.castShadow(img, L, 0, 0, 1.5, 1, 205); img.blit(L, 0, 0); return img;
  }

  function screen(L, x, y, w, h, kind, s) {
    box(L, x, y, w, h, 0x4e5450, 3, { seed: s });
    for (var j = 2; j < h - 3; j++) for (var i = 2; i < w - 2; i++) {
      var c = (j & 1) ? [22, 44, 28] : [28, 56, 34];
      if (kind === 'text' && (j % 3 === 1) && i < 3 + ((R.hash(j, 0, s) * (w - 5)) | 0)) c = [90, 170, 100];
      if (kind === 'wave' && Math.abs(j - (h / 2 - 1) - Math.round(Math.sin(i * 0.9) * 2)) < 1) c = [110, 200, 120];
      L.set(x + i, y + j, c);
    }
  }
  var DESIGNS = {
    'command center': { wall: 'steel', wallBase: 0x3e5250, floor: 'grate', floorBase: 0x4a4e50, side: 0x34403e,
      draw: function (img, W) {
        withObjects(img, function (L) {

          var mx = 38, my = 16, mw = 50, mh = 32, paper = ramp(0xc4b48a);
          for (var j = -1; j <= mh; j++) for (var i = -1; i <= mw; i++) { if (i + (mh - j) > mw + mh - 7 && j < 7) continue; L.set(mx + i, my + j, OUT); }
          for (j = 0; j < mh; j++) for (i = 0; i < mw; i++) {
            if (i + (mh - j) > mw + mh - 8 && j < 7) continue;
            var c = T(paper, 2 + (g(i, j, 5, 0.8)));
            if ((i * 3 + j * 2) % 17 === 0 || j === 13 || i === 21) c = T(paper, 0);
            if (Math.abs(j - 22 - Math.round(Math.sin(i * 0.25) * 3)) < 1.2) c = [90, 110, 120];
            if (R.hash(i >> 2, j >> 2, 8) < 0.06) c = T(paper, 1);
            L.set(mx + i, my + j, c);
          }
          [[48, 22], [62, 30], [80, 24]].forEach(function (p) { L.set(p[0], p[1], [180, 40, 36]); L.set(p[0] + 1, p[1], [120, 24, 22]); });
          R.line(L, 48, 22, 62, 30, [150, 40, 36]); R.line(L, 62, 30, 80, 24, [150, 40, 36]);

          box(L, 8, 88, W - 16, 24, 0x5a6266, 4, { seed: 21, fill: function (i, j, c) { if (j > 4 && j < 10 && i % 9 > 1 && i % 9 < 5) return [40, 46, 44]; if (j === 14 && i % 12 === 3) return [190, 160, 60]; } });
          screen(L, 14, 66, 20, 18, 'text', 31); screen(L, 54, 64, 22, 20, 'radar', 32); screen(L, 94, 66, 20, 18, 'wave', 33);
          box(L, 40, 76, 10, 7, 0x6a5a40, 2, { seed: 34 }); rod(L, 48, 70, 52, 50, 0.6, 0x9a9a9a, 0);

          R.line(L, W / 2, CEIL, W / 2, 10, [40, 40, 40]); blob(L, W / 2, 12, 4, 2.5, 0x7a7a6a, 0, 2);
        });
        glow(img, W / 2, 16, 26, [255, 220, 150], 70);
      },
      loops: [
        { id: 'radar-sweep', x: 56, y: 63, w: 18, h: 15, period: 3200, active: 3200, frames: 8, note: 'radar sweep on the middle screen, always running, one turn every 3.2 s' },
        { id: 'map-pin-blink', x: 60, y: 28, w: 5, h: 5, period: 5000, active: 600, frames: 2, note: 'red pin on the city map blinks once every 5 s' }
      ] },
    'medical': { wall: 'tiles', wallBase: 0x9aaaa0, floor: 'tiles', floorBase: 0x8a948c, side: 0x7a8880,
      draw: function (img, W) {
        withObjects(img, function (L) {

          for (var j = 0; j < 20; j++) for (var i = 0; i < 20; i++) { var inC = (i >= 7 && i < 13) || (j >= 7 && j < 13); if (inC && R.hash(i, j, 41) > 0.12) img.set(14 + i, 18 + j, T(ramp(0x4a8a5a), 2 + (g(i, j, 42, 0.8)))); }

          box(L, 8, 92, 22, 40, 0x8a8c84, 3, { seed: 43, fill: function (i, j, c) { if (j < 0) return; if (i > 2 && i < 19 && (j === 12 || j === 24)) return T(ramp(0x6a6c64), 1); if (i > 2 && i < 19 && j > 2 && j < 34 && j % 12 > 6 && (i % 5) < 3) return [[180, 70, 50], [70, 120, 160], [200, 180, 90]][(i + j) % 3]; } });

          box(L, 40, 112, 58, 6, 0x5a5e5a, 2, { seed: 44 });
          box(L, 41, 104, 56, 8, 0xc8c4b4, 3, { seed: 45 });
          box(L, 76, 102, 20, 10, 0x4a7a7a, 3, { seed: 46, fill: function (i, j) { if (i > 5 && i < 11 && j > 1 && j < 5) return [150, 120, 80]; } });
          blob(L, 47, 99, 6, 3, 0xe0dcd0, 0, 4);
          [[42, 118], [95, 118]].forEach(function (p) { rod(L, p[0], 112, p[0], p[1], 0.8, 0x4a4a4a); });

          rod(L, 106, 40, 106, 116, 0.8, 0x9a9a9a, 0); rod(L, 101, 116, 111, 116, 0.8, 0x6a6a6a, 0);
          blob(L, 106, 48, 4, 6, 0xb8d0d8, 1, 5); R.line(L, 106, 56, 106, 60, [180, 190, 190]); R.line(L, 106, 66, 100, 100, [190, 200, 200]);

          screen(L, 66, 44, 22, 16, 'none', 47); rod(L, 77, 60, 77, 64, 1, 0x4a4a4a);
        });
      },
      loops: [
        { id: 'iv-drip', x: 104, y: 58, w: 5, h: 10, period: 2400, active: 800, frames: 4, note: 'a drop forms and falls in the IV drip chamber every 2.4 s' },
        { id: 'heart-monitor', x: 68, y: 43, w: 18, h: 10, period: 1500, active: 1500, frames: 6, note: 'pulse trace runs across the monitor, one beat every 1.5 s' }
      ] },
    'power plant': { wall: 'corrugated', wallBase: 0x6a6458, floor: 'concrete', floorBase: 0x5a5852, side: 0x4e4a42,
      draw: function (img, W) {
        withObjects(img, function (L) {

          rod(L, 28, CEIL, 28, 74, 3, 0x5a5654, 0); rod(L, 28, 74, 34, 78, 3, 0x5a5654, 0);

          box(L, 12, 80, 60, 32, 0x5a6a3a, 5, { seed: 51, fill: function (i, j) {
            if (j < 0) return; if (j > 22) return ((i + j) >> 2) & 1 ? [200, 170, 40] : [40, 36, 30];
            if (j > 3 && j < 16 && i > 36 && i < 56 && (i & 1)) return [40, 46, 30];
            if (i === 30 || (j === 18)) return T(ramp(0x5a6a3a), 0);
            if (i > 6 && i < 14 && j > 4 && j < 10) return [190, 60, 40]; } });

          blob(L, 94, 94, 15, 15, 0x4a4a48, 0, 6); blob(L, 94, 94, 11, 11, 0x2e2e2c, -1, 7);
          R.line(L, 66, 82, 92, 80, OUT); R.line(L, 66, 106, 92, 108, OUT);

          box(L, 100, 34, 18, 22, 0x6a6e70, 3, { seed: 52, fill: function (i, j) { if (j > 3 && j < 16 && i > 3 && i < 14 && (i % 3 === 0)) return [30, 30, 30]; if (j === 1 && i === 15) return [200, 40, 30]; } });
          R.line(L, 104, 56, 100, 80, [30, 30, 30]); R.line(L, 112, 56, 116, 86, [30, 30, 30]); R.line(L, 108, 56, 108, 70, [120, 40, 30]);

          box(L, 110, 104, 9, 12, 0x9a3a2a, 2, { seed: 53 }); box(L, 98, 108, 9, 8, 0x8a7a2a, 2, { seed: 54 });

          R.line(L, 60, CEIL, 60, 9, [40, 40, 40]); blob(L, 60, 11, 2.5, 2.5, 0xf0d890, 2, 8);
        });
        glow(img, 60, 12, 22, [255, 210, 140], 60);
      },
      loops: [
        { id: 'flywheel-spin', x: 83, y: 83, w: 23, h: 23, period: 800, active: 800, frames: 4, note: 'flywheel spokes turn, one turn every 0.8 s, always running' },
        { id: 'fuse-sparks', x: 96, y: 52, w: 26, h: 14, period: 14000, active: 700, frames: 4, note: 'the fuse box spits a few sparks every 14 s' },
        { id: 'chimney-smoke', x: 5, y: -58, w: 18, h: 30, period: 6000, active: 3000, frames: 6, roof: true, note: 'a puff of exhaust smoke rises from the roof stack every 6 s (surface only)' }
      ] },
    'hydroponics': { wall: 'plywood', wallBase: 0x8a7656, floor: 'concrete', floorBase: 0x5e5a50, side: 0x6a5a44,
      draw: function (img, W) {
        withObjects(img, function (L) {

          rod(L, SIDE, 10, W - SIDE, 10, 1.6, 0x7a7e80, 0); blob(L, 64, 10, 3, 2.5, 0x6a6e70, 0, 3);
          [8, 68].forEach(function (sx, k) {
            rod(L, sx + 1, 22, sx + 1, 118, 1, 0x6a6a64, 0); rod(L, sx + 51, 22, sx + 51, 118, 1, 0x6a6a64, 0);
            [44, 76, 108].forEach(function (sy, tier) {

              box(L, sx + 4, sy - 22, 44, 3, 0x3a3a3e, 1, { seed: 60 + tier, fill: function (i, j) { if (j >= 1) return [230, 120, 220]; } });

              box(L, sx + 2, sy, 48, 6, 0x6a5a48, 2, { seed: 63 + tier });

              for (var p = 0; p < 6; p++) {
                var px = sx + 6 + p * 8, h = 6 + Math.floor(R.hash(p, tier, 70 + k) * 7);
                rod(L, px, sy - 2, px + (p & 1 ? 1 : -1), sy - h, 0.6, 0x4a7a30, 0);
                blob(L, px - 2, sy - h + 1, 3, 2, 0x4e8a34, 0, p + tier);
                blob(L, px + 2, sy - h + 3, 3, 2, 0x5a9a3a, 0, p + tier + 9);
                if (R.hash(p, tier, 80 + k) < 0.3) blob(L, px + 1, sy - 3, 1.6, 1.6, 0xc04a30, 1, 3);
              }
            });
          });
        });

        [8, 68].forEach(function (sx) { [44, 76, 108].forEach(function (sy) { for (var y = sy - 18; y < sy; y++) for (var x = sx + 4; x < sx + 48; x++) img.mix(x, y, [230, 120, 220], 40); }); });
      },
      loops: [
        { id: 'leaf-sway', x: 70, y: 86, w: 50, h: 20, period: 5000, active: 1200, frames: 3, note: 'a row of leaves sways under the fan every 5 s' },
        { id: 'pipe-drip', x: 62, y: 12, w: 5, h: 18, period: 3000, active: 700, frames: 3, note: 'the leaky pipe joint drips every 3 s' }
      ] },
    'barracks': { wall: 'planks', wallBase: 0x6a5038, floor: 'planks', floorBase: 0x5a4430, side: 0x4e3c2a,
      draw: function (img, W) {
        withObjects(img, function (L) {

          box(L, 40, 30, 16, 20, 0xb0a080, 0, { seed: 81, fill: function (i, j) { if (j > 3 && j < 12 && i > 3 && i < 12) return [120, 80, 60]; if (i + j > 28) return null; } });
          box(L, 150, 26, 18, 14, 0x8a9aa0, 0, { seed: 82, fill: function (i, j) { if (j > 8) return [70, 80, 90]; } });

          R.line(L, 120, 22, 186, 26, [60, 50, 40]);
          box(L, 128, 24, 12, 12, 0x7a5a4a, 0, { seed: 83, fill: function (i, j) { if (j > 9 && (i & 1)) return null; if (i > 6 && j > 3 && j < 7) return [90, 110, 80]; } });
          box(L, 150, 25, 4, 8, 0x8a8a7a, 0, { seed: 84 }); box(L, 158, 25, 4, 7, 0x6a6a8a, 0, { seed: 85 });

          [12, 78].forEach(function (bx, k) {
            rod(L, bx, 40, bx, 118, 1.2, 0x5a5e60, 0); rod(L, bx + 52, 40, bx + 52, 118, 1.2, 0x5a5e60, 0);
            [64, 104].forEach(function (by, level) {
              box(L, bx + 1, by + 4, 51, 4, 0x5a5e60, 1, { seed: 86 + k });
              box(L, bx + 2, by, 49, 5, 0xb8b0a0, 2, { seed: 88 + k + level });
              var blank = [0x5a6a4a, 0x7a4a3a, 0x4a5a7a, 0x6a5a3a][k * 2 + level];
              box(L, bx + 16, by - 1, 35, 6, blank, 2, { seed: 90 + k + level, fill: function (i, j) { if (j >= 0 && i > 10 && i < 16 && j < 3) return T(ramp(0xa08a60), 2); if (j === 5 && (i % 3 === 0)) return null; } });
              if (!(k === 0 && level === 1)) blob(L, bx + 8, by - 2, 5, 2.5, 0xd8d0c0, 0, 9 + level);
            });
          });

          box(L, 146, 104, 34, 14, 0x4a5a3a, 4, { seed: 95, fill: function (i, j) { if (j === 2 || i === 16) return [50, 46, 36]; if (j === 5 && i > 14 && i < 19) return [190, 170, 90]; } });

          R.line(L, 116, CEIL, 116, 14, [40, 40, 40]);
        });
        glow(img, 116, 17, 30, [255, 214, 150], 60);
      },
      loops: [
        { id: 'bulb-flicker', x: 112, y: 13, w: 9, h: 8, period: 9000, active: 700, frames: 5, note: 'the bare bulb flickers every 9 s' },
        { id: 'sleeper-breath', x: 14, y: 96, w: 18, h: 8, period: 4000, active: 4000, frames: 4, note: 'someone asleep in the lower bunk: head and blanket rise and fall, one breath every 4 s' }
      ] },
    '_built': { wall: 'concrete', wallBase: 0x7a7670, floor: 'concrete', floorBase: 0x66625a, side: 0x5a5650,
      draw: function (img, W) {
        withObjects(img, function (L) {

          rod(L, 14, 30, 14, 118, 1, 0x8a8a80, 0); rod(L, 44, 30, 44, 118, 1, 0x8a8a80, 0); rod(L, 14, 60, 44, 60, 1, 0x8a8a80, 0); rod(L, 14, 30, 44, 30, 1, 0x8a8a80, 0); rod(L, 14, 60, 44, 118, 0.7, 0x7a7a70, 0);
          box(L, 12, 58, 34, 3, 0x9a7a4a, 2, { seed: 101 });
          box(L, 60, 108, 10, 10, 0xb0b4b8, 2, { seed: 102, fill: function (i, j) { if (j > 1 && j < 4) return [180, 160, 60]; } });
          box(L, 72, 110, 9, 8, 0xb0b4b8, 2, { seed: 103, fill: function (i, j) { if (j > 1 && j < 4) return [80, 120, 160]; } });
          box(L, W - 34, 108, 20, 10, 0xa03a2a, 3, { seed: 104 });
          rod(L, W - 50, 118, W - 46, 78, 0.8, 0x4a4a4a, 0); rod(L, W - 42, 118, W - 46, 78, 0.8, 0x4a4a4a, 0);
        });
      },
      loops: [
        { id: 'work-lamp-sway', x: -58, y: 66, w: 28, h: 16, fromRight: true, period: 7000, active: 2000, frames: 4, note: 'the work lamp head wobbles and flickers every 7 s (new, unfurnished room)' }
      ] }
  };
  function designFor(type) { return DESIGNS[type] || DESIGNS._built; }
  var ROOM_TYPES = ['command center', 'medical', 'power plant', 'hydroponics', 'barracks'];

  var bakeCache = {};
  function bake(key, fn) { return bakeCache[key] || (bakeCache[key] = fn()); }

  function buildRoom(type, cells) {
    var d = designFor(type), W = cells * CELL, seed = 17 + type.length * 7 + cells;
    var img = shell(W, MAT[d.wall](d.wallBase, seed), (function (f) { return function (x, y, depth) { var c = f(x, y); var k = 0.78 + Math.min(1, depth / 0.35) * 0.22; return [c[0] * k, c[1] * k, c[2] * k]; }; })(MAT[d.floor](d.floorBase, seed + 3)), d.side, seed);
    d.draw(img, W);
    return img;
  }
  function room(type, cells, broken) {
    var key = 'room|' + (DESIGNS[type] ? type : '_built') + '|' + cells + (broken ? '|broken' : '');
    return bake(key, function () {
      var img = buildRoom(type, cells);
      if (broken) breakRoom(img, cells * CELL, 31 + cells);
      return R.bake(img);
    });
  }
  function brokenCable(W) { return { x: Math.round(W * 0.62), y0: CEIL, y1: 46 }; }
  function breakRoom(img, W, s) {

    var d = img.d;
    for (var i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; var r = d[i], g2 = d[i + 1], b = d[i + 2], l = (r * 0.3 + g2 * 0.59 + b * 0.11);
      d[i] = (r * 0.30 + l * 0.12) * 0.95; d[i + 1] = (g2 * 0.30 + l * 0.13) * 0.98; d[i + 2] = (b * 0.34 + l * 0.16) + 6; }

    var bc = brokenCable(W), sx = bc.x;
    img.each(SIDE, CEIL, W - SIDE, INNER - FLOOR, function (fx, fy) { var dx = (fx - sx) / 26, dy = (fy - 30) / 40, q = dx * dx + dy * dy, n = R.fbm(fx * 0.12, fy * 0.12, s); var k = Math.max(0, 1 - q) * (0.35 + n * 0.5); if (k > 0) img.mixS(R.SC.sx, R.SC.sy, [8, 8, 10], Math.min(0.75, k)); return null; });
    var L = new R.Img(W, H, R.SS);

    R.poly(L, [[sx - 30, INNER - 6], [sx - 6, INNER - 30], [sx - 2, INNER - 27], [sx - 25, INNER - 3]], function (x, y, u, v) { return T(ramp(0x3a3a3c), 1.2 + u * 1.2 + g(x, y, s, 0.6)); });
    for (var k = 0; k < 7; k++) blob(L, sx - 34 + k * 7 + (k & 1) * 2, INNER - 4 - (k % 3) * 0.8, 1.6 + (k % 3) * 0.6, 1.1 + (k & 1) * 0.4, 0x3a3836, 0, k + s);

    for (var t = 0; t < 1; t += 0.02) { var y = bc.y0 + (bc.y1 - bc.y0) * t, x = sx + Math.sin(t * 3.2) * 3 * t; R.ellipse(L, x, y, 0.8, 0.8, function () { return [20, 20, 22]; }); }
    rod(L, sx + Math.sin(3.2) * 3, bc.y1, sx + Math.sin(3.2) * 3 + 1, bc.y1 + 3, 0.5, 0x8a5a30, 0);
    R.castShadow(img, L, 0, 0, 3, 2, 190); img.blit(L, 0, 0);
  }
  var BROKEN_LOOPS = [
    { id: 'broken-sparks', dx: -7, dy: -2, w: 16, h: 22, period: 3700, active: 600, frames: 4, note: 'the cut cable spits a short shower of sparks every ~4 s; the room\'s normal loops stop while it is broken' },
    { id: 'broken-smoke', dx: -12, dy: -40, w: 24, h: 40, period: 6100, active: 3000, frames: 6, note: 'a thin wisp of smoke curls up by the cable' }
  ];
  function brokenLoopPos(lp, cells) { var bc = brokenCable(cells * CELL); return { x: bc.x + Math.round(Math.sin(3.2) * 3) + lp.dx, y: bc.y1 + lp.dy }; }

  function pn(x, y, per, s) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per;
    var a = R.hash(x0, yi, s), b = R.hash(x1, yi, s), c = R.hash(x0, yi + 1, s), e = R.hash(x1, yi + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
  }
  function pfbm(x, y, s) { return pn(x / 16, y / 16, 4, s) * 0.5 + pn(x / 8, y / 8, 8, s + 1) * 0.3 + pn(x / 4, y / 4, 16, s + 2) * 0.2; }
  var STRATA = [
    [0, 0x3e2e22, 'topsoil'], [26, 0x5c4230, 'loam'], [70, 0x7a5434, 'clay'], [120, 0x806e56, 'gravel'], [176, 0x605a54, 'stone'],
    [300, 0x48464c, 'dark rock'], [460, 0x34343e, 'deep rock'], [640, 0x2a2a34, 'bedrock']
  ];
  function strataAt(depth, x) {
    var k = 0; for (var i = 1; i < STRATA.length; i++) {
      var wav = Math.sin(x / 64 * Math.PI * 2 + i * 1.7) * 3 + Math.sin(x / 64 * Math.PI * 4 + i) * 1.5 + (pn(x / 8, i * 5, 8, 600 + i) - 0.5) * 6;
      if (depth >= STRATA[i][0] + wav) k = i;
    }
    return k;
  }
  function rock(variant, f) {
    f = Math.max(1, Math.min(6, f || 1));
    return bake('rock|' + f + '|' + variant, function () {
      var img = new R.Img(CELL, H, R.SS), s = 300 + variant * 13 + f * 101, d0 = (f - 1) * H, r = R.rng(s);
      img.each(0, 0, CELL, H - 1e-6, function (fx, fy) {
        var depth = d0 + fy, k = strataAt(depth, fx), rm = ramp(STRATA[k][1]);
        var n = pfbm(fx, depth, s + k), t = 1.7 + (n - 0.5) * 1.6 + R.fine(s) * 0.5;
        t += Math.sin(depth * 0.9 + pn(fx / 4, depth / 6, 16, s + 9) * 6) * 0.12;
        var kU = strataAt(depth - 1.1, fx); if (kU !== k) t -= 0.9; else if (strataAt(depth - 2.2, fx) !== k) t += 0.35;
        var c = T(rm, t), dark = Math.max(0.55, 1 - depth / 1700); return [c[0] * dark, c[1] * dark, c[2] * dark];
      });

      var nStones = 6 + f * 2;
      for (var q = 0; q < nStones; q++) {
        var big = r() < 0.18, rx = big ? 4 + r() * (2 + f) : 1.2 + r() * 2.6, ry = rx * (0.55 + r() * 0.3), cx = rx + 3 + r() * (CELL - 2 * rx - 6), cy = ry + 3 + r() * (H - 2 * ry - 6);
        (function (q, rx, ry, cx, cy) {
          var kk = strataAt(d0 + cy, cx), base = kk <= 1 ? 0x7a7062 : kk <= 3 ? 0x8a8070 : kk <= 4 ? 0x7a7672 : 0x5e5c64, rmS = ramp(base), rot = r() * 6.28, sd = s + q;
          img.each(cx - rx, cy - ry, cx + rx + 1.6, cy + ry + 1.6, function (fx, fy) { var nx = (fx - cx - 1) / (rx + 0.4), ny = (fy - cy - 0.9) / (ry + 0.4), qq = nx * nx + ny * ny; if (qq <= 1) img.mixS(R.SC.sx, R.SC.sy, [10, 8, 8], 0.5 * (1 - qq * 0.6)); return null; });
          R.ellipse(img, cx, cy, rx, ry, function (x, y, nx, ny) {
            var w = 1 + (pn((Math.atan2(ny, nx) + 3.1416) * 2.546, q, 16, sd) - 0.5) * 0.35; if (nx * nx + ny * ny > w * w) return null;
            var cr = R.vnoise(R.SC.fx * 0.9 + rot, R.SC.fy * 0.9, sd) - 0.5; return T(rmS, R.toneFor(nx, ny, cr * 0.8 + R.fine(sd) * 0.3, -0.1));
          });
        })(q, rx, ry, cx, cy);
      }
      if (f === 1) {
        var rootRm = ramp(0x8a6a48);
        for (var rt = 0; rt < 3 + variant; rt++) {
          var x = 8 + r() * 48, y = 0, wdt = 1.1 + r() * 0.7, len = 40 + r() * 60, ang = (r() - 0.5) * 0.5;
          for (var st = 0; st < len; st += 1) {
            var nx2 = x + Math.sin(st * 0.08 + rt) * 0.9 + ang, ny2 = y + 1, w2 = wdt * (1 - st / len) + 0.25;
            R.capsule(img, x, y, nx2, ny2, w2, function (xi, yi, ox) { return T(rootRm, 2.2 - ox * 1.2); }); x = nx2; y = ny2; if (x < 2 || x > CELL - 2) break;
            if (r() < 0.035 && w2 > 0.6) { var bx = x, by = y, bl = 8 + r() * 14, dir = r() < 0.5 ? -1 : 1; for (var b2 = 0; b2 < bl; b2++) { var nbx = bx + dir * 0.6, nby = by + 0.8; if (nbx < 2 || nbx > CELL - 2) break; R.capsule(img, bx, by, nbx, nby, 0.45 * (1 - b2 / bl) + 0.2, function (xi, yi, ox) { return T(rootRm, 2 - ox); }); bx = nbx; by = nby; } }
          }
        }
      }
      if (f >= 4 && variant === 1) {
        for (var v = 0; v < CELL; v += 0.5) { var vy = 60 + Math.sin(v / 64 * Math.PI * 2) * 10 + Math.sin(v / 64 * Math.PI * 6) * 2; R.ellipse(img, v, vy, 0.5, 0.45, function () { return [150, 140, 120]; }); }
      }
      return R.bake(img);
    });
  }

  var EARTH_SEED = 300;
  function wn(x, y, s) { return R.vnoise(x, y, s); }
  function wfbm(x, y, s) { return wn(x / 16, y / 16, s) * 0.5 + wn(x / 8, y / 8, s + 1) * 0.3 + wn(x / 4, y / 4, s + 2) * 0.2; }
  function strataEdges(WX) {
    var e = [0];
    for (var i = 1; i < STRATA.length; i++) e.push(STRATA[i][0] + Math.sin(WX / 97 * Math.PI * 2 + i * 1.7) * 3 + Math.sin(WX / 41.3 * Math.PI * 2 + i) * 1.5 + (wn(WX / 8, i * 5, 600 + i) - 0.5) * 6 + (wn(WX / 60, i * 3, 650 + i) - 0.5) * 8);
    return e;
  }
  function stratumOf(e, depth) { var k = 0; for (var i = 1; i < e.length; i++) if (depth >= e[i]) k = i; return k; }
  function cov(dpx) { return dpx <= -0.5 ? 1 : dpx >= 0.5 ? 0 : 0.5 - dpx; }
  function stonesFor(f, cx) {
    var r = R.rng((Math.imul(f, 7919) ^ Math.imul(cx, 104729) ^ 0x5bd1e995) >>> 0), n = 4 + f * 2 + Math.floor(r() * 5), out = [];
    for (var q = 0; q < n; q++) {
      var big = r() < 0.16, rx = big ? 4 + r() * (2 + Math.min(6, f)) : 1.1 + r() * 2.8, ry = rx * (0.5 + r() * 0.35);
      out.push({ cx: r() * CELL, cy: r() * H, rx: rx, ry: ry, rot: r() * 6.28, sd: (f * 131 + cx * 17 + q) | 0, lump: r() * 100 });
    }
    return out;
  }
  function rootsFor(cx) {
    var r = R.rng((Math.imul(cx, 2654435761) ^ 0x1234567) >>> 0), n = Math.floor(r() * 5), roots = [];
    for (var k = 0; k < n; k++) {
      var x = r() * CELL, y = -1, w0 = 0.9 + r() * 0.9, len = 30 + r() * 80, drift = (r() - 0.5) * 0.7, ph = r() * 6.28, segs = [];
      for (var st = 0; st < len; st++) {
        var nx = x + Math.sin(st * (0.05 + r() * 0.06) + ph) * 0.8 + drift, ny = y + 0.9 + r() * 0.3, w = w0 * (1 - st / len) + 0.22;
        segs.push([x, y, nx, ny, w]); x = nx; y = ny;
        if (r() < 0.03 && w > 0.55) { var bx = x, by = y, bl = 6 + r() * 16, dir = r() < 0.5 ? -1 : 1; for (var b = 0; b < bl; b++) { var nbx = bx + dir * (0.4 + r() * 0.5), nby = by + 0.7 + r() * 0.3; segs.push([bx, by, nbx, nby, 0.42 * (1 - b / bl) + 0.18]); bx = nbx; by = nby; } }
      }
      roots.push(segs);
    }
    return roots;
  }
  function rockAt(f, x) {
    f = Math.max(1, f | 0);
    var A = R.ART, img = new R.Img(CELL, H, A), d = img.d, Wd = CELL * A, Hd = H * A, d0 = (f - 1) * H, wx0 = x * CELL;
    var dark0 = function (depth) { return Math.max(0.55, 1 - depth / 1700); };

    for (var px = 0; px < Wd; px++) {
      var fx = (px + 0.5) / A, WX = wx0 + fx, e = strataEdges(WX);
      for (var py = 0; py < Hd; py++) {
        var fy = (py + 0.5) / A, depth = d0 + fy, k = stratumOf(e, depth), rm = ramp(STRATA[k][1]);
        var n = wfbm(WX, depth, EARTH_SEED + k * 7), t = 1.7 + (n - 0.5) * 1.6 + (R.hash(x * Wd + px, (f - 1) * Hd + py, 311) - 0.5) * 0.5;
        t += Math.sin(depth * 0.9 + wn(WX / 4, depth / 6, 309) * 6) * 0.12;
        if (stratumOf(e, depth - 1.1) !== k) t -= 0.9; else if (stratumOf(e, depth - 2.2) !== k) t += 0.35;
        var c = T(rm, t), dk = dark0(depth), i = (py * Wd + px) * 4;
        d[i] = c[0] * dk; d[i + 1] = c[1] * dk; d[i + 2] = c[2] * dk; d[i + 3] = 255;
      }
    }
    function blend(px, py, c, a) { if (a <= 0 || px < 0 || py < 0 || px >= Wd || py >= Hd) return; var i = (py * Wd + px) * 4; d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; }

    for (var df = -1; df <= 1; df++) for (var dx = -1; dx <= 1; dx++) {
      var ff = f + df; if (ff < 1) continue;
      stonesFor(ff, x + dx).forEach(function (st) {
        var cx = st.cx + dx * CELL, cy = st.cy + df * H, sdepth = (ff - 1) * H + st.cy, e = strataEdges(wx0 + cx), kk = stratumOf(e, sdepth);
        var base = kk <= 1 ? 0x7a7062 : kk <= 3 ? 0x8a8070 : kk <= 4 ? 0x7a7672 : 0x5e5c64, rmS = ramp(base), dk = dark0(sdepth);
        var x0 = Math.floor((cx - st.rx - 1) * A), x1 = Math.ceil((cx + st.rx + 2) * A), y0 = Math.floor((cy - st.ry - 1) * A), y1 = Math.ceil((cy + st.ry + 2) * A);
        if (x1 < 0 || y1 < 0 || x0 >= Wd || y0 >= Hd) return;
        var rmin = Math.min(st.rx, st.ry) * A;
        for (var py2 = Math.max(0, y0); py2 <= Math.min(Hd - 1, y1); py2++) for (var px2 = Math.max(0, x0); px2 <= Math.min(Wd - 1, x1); px2++) {
          var ax = (px2 + 0.5) / A, ay = (py2 + 0.5) / A;
          var sx = (ax - cx - 0.9) / (st.rx + 0.4), sy = (ay - cy - 0.8) / (st.ry + 0.4), sq = Math.sqrt(sx * sx + sy * sy);
          if (sq < 1.05) blend(px2, py2, [10, 8, 8], 0.5 * (1 - Math.min(1, sq) * 0.6) * cov((sq - 1) * rmin));
          var nx = (ax - cx) / st.rx, ny = (ay - cy) / st.ry, q = Math.sqrt(nx * nx + ny * ny);
          var w = 1 + (wn(Math.atan2(ny, nx) * 2.2 + st.lump, st.lump, st.sd) - 0.5) * 0.35, a = cov((q - w) * rmin);
          if (a <= 0) continue;
          var cr = wn((wx0 + ax) * 0.9 + st.rot, (d0 + ay) * 0.9, st.sd) - 0.5, c = T(rmS, R.toneFor(nx / w, ny / w, cr * 0.8, -0.1));
          blend(px2, py2, [c[0] * dk, c[1] * dk, c[2] * dk], a);
        }
      });
    }

    if (f === 1) {
      var rootRm = ramp(0x8a6a48);
      for (var dx2 = -1; dx2 <= 1; dx2++) rootsFor(x + dx2).forEach(function (segs) {
        segs.forEach(function (sg) {
          var ax0 = sg[0] + dx2 * CELL, ay0 = sg[1], ax1 = sg[2] + dx2 * CELL, ay1 = sg[3], rw = sg[4];
          var bx0 = Math.floor((Math.min(ax0, ax1) - rw - 1) * A), bx1 = Math.ceil((Math.max(ax0, ax1) + rw + 1) * A), by0 = Math.floor((Math.min(ay0, ay1) - rw - 1) * A), by1 = Math.ceil((Math.max(ay0, ay1) + rw + 1) * A);
          if (bx1 < 0 || bx0 >= Wd || by1 < 0 || by0 >= Hd) return;
          var vx = ax1 - ax0, vy = ay1 - ay0, vv = vx * vx + vy * vy || 1;
          for (var py3 = Math.max(0, by0); py3 <= Math.min(Hd - 1, by1); py3++) for (var px3 = Math.max(0, bx0); px3 <= Math.min(Wd - 1, bx1); px3++) {
            var qx = (px3 + 0.5) / A, qy = (py3 + 0.5) / A, tt = Math.max(0, Math.min(1, ((qx - ax0) * vx + (qy - ay0) * vy) / vv));
            var ox = qx - (ax0 + vx * tt), oy = qy - (ay0 + vy * tt), dist = Math.sqrt(ox * ox + oy * oy), a3 = cov((dist - rw) * A);
            if (a3 > 0) { var c3 = T(rootRm, 2.2 - (ox / (rw + 0.01)) * 1.2); blend(px3, py3, c3, a3); }
          }
        });
      });
    }

    if (f >= 4) {
      for (var px4 = 0; px4 < Wd; px4++) {
        var WX4 = wx0 + (px4 + 0.5) / A, on = wn(WX4 / 300, f * 7, 901); if (on < 0.55) continue;
        var vyA = 60 + (wn(WX4 / 40, f, 902) - 0.5) * 40 + Math.sin(WX4 / 9.7) * 2, a4 = Math.min(1, (on - 0.55) * 8);
        for (var py4 = Math.max(0, Math.floor((vyA - 1.5) * A)); py4 <= Math.min(Hd - 1, Math.ceil((vyA + 1.5) * A)); py4++) blend(px4, py4, [150, 140, 120], a4 * cov((Math.abs((py4 + 0.5) / A - vyA) - 0.45) * A));
      }
    }
    return R.bake(img);
  }

  function cutEdge(side, f) {
    f = Math.max(1, Math.min(6, f || 1));
    return bake('edge|' + side + '|' + f, function () {
      var img = new R.Img(CELL, H, R.SS), s = 700 + f * 7 + side.charCodeAt(0), band = 7;
      img.each(0, 0, CELL, H - 1e-6, function (fx, fy) {
        var dEdge = side === 'L' ? fx : side === 'R' ? CELL - fx : side === 'T' ? fy : H - fy, along = side === 'L' || side === 'R' ? fy : fx;
        if (dEdge > band + 3) return null;
        var rough = (R.vnoise(along * 0.35, 0, s) - 0.5) * 2.6 + (R.vnoise(along * 1.4, 3, s + 1) - 0.5) * 1.1 + 1.4, e = dEdge - rough;
        if (e < 0) return [22, 18, 16, 255];
        if (e < 1.1) return side === 'L' || side === 'T' ? [190, 166, 134, 0.8 * 255] : [26, 20, 18, 0.8 * 255];
        if (e < band) {
          var k = 1 - (e - 1.1) / (band - 1.1);
          if (side === 'B') return [8, 6, 6, k * 0.6 * 255];
          if (side === 'R') return [10, 8, 8, k * 0.42 * 255];
          if (side === 'L') return [230, 205, 170, k * 0.18 * 255];
          return [210, 190, 160, k * 0.16 * 255];
        }
        var mk = R.vnoise(along * 0.25, e * 0.6, s + 4); return mk > 0.8 ? [12, 10, 8, (mk - 0.8) * 2.4 * 255] : null;
      });
      if (side === 'B') { var rr = R.rng(s); for (var k = 0; k < 6; k++) blob(img, 4 + rr() * 56, H - 3.5 - rr() * 1.4, 0.9 + rr() * 0.9, 0.7 + rr() * 0.5, 0x6a5a48, 0, k); }
      return R.bake(img);
    });
  }

  function dug(digging, variant) {
    variant = variant || 0;
    return bake('dug|' + (digging ? 1 : 0) + '|' + variant, function () {
      var img = shell(CELL, MAT.earth(0x5a4a38, 201), MAT.earth(0x4a3e30, 203), 0x463a2c, 205);
      withObjects(img, function (L) {
        rod(L, 9, CEIL + 2, 9, INNER - 4, 2, 0x7a5a36, 0); rod(L, CELL - 10, CEIL + 2, CELL - 10, INNER - 4, 2, 0x7a5a36, 0); rod(L, 7, 9, CELL - 8, 9, 2, 0x7a5a36, 0);
        if (digging) {
          var rr = ramp(0x5e5a54), face = [[30, CEIL], [CELL, CEIL], [CELL, INNER], [24, INNER], [34, 80], [28, 40]];
          R.poly(L, face.map(function (p) { return [p[0] - 1, p[1]]; }), function () { return OUT; });
          R.poly(L, face, function (x, y) { var t = 2 + (g(x, y, 9, 1.2) + g(x >> 2, y >> 2, 10, 0.9)); if (x < 40 && R.hash(x, y >> 2, 12) < 0.3) t = 3; return T(rr, t); });
          for (var m = 0; m < 5; m++) R.line(L, 34 + m * 2, 30 + m * 16, 40 + m * 2, 36 + m * 16, OUT);
          for (var k = 0; k < 8; k++) blob(L, 12 + k * 3, INNER - 4 - (k % 3), 2.5, 1.8, 0x6a6052, 0, k);
          rod(L, 18, 110, 26, 92, 0.8, 0x7a5a36, 0); rod(L, 22, 90, 31, 95, 1, 0x7a7e80, 0);
        } else if (variant === 0) { R.line(L, 9, 12, 9, 20, [40, 40, 40]); blob(L, 9, 22, 2.5, 3, 0xd8a050, 2, 3); }
        else if (variant === 1) { box(L, 20, 120, 18, 12, 0x8a6a44, 3, { seed: 220 }); box(L, 24, 108, 12, 9, 0x7a5a3a, 2, { seed: 221 }); }
        else { rod(L, 40, 122, 46, 88, 0.8, 0x7a5a36, 0); box(L, 37, 124, 8, 4, 0x7a7e80, 1, { seed: 222 }); for (var q = 0; q < 5; q++) blob(L, 16 + q * 4, 124 - (q & 1), 2.5, 1.6, 0x6a6052, 0, q); }
      });
      if (!digging && variant === 0) glow(img, 9, 22, 18, [255, 200, 120], 70);
      return R.bake(img);
    });
  }
  function stairs(isTop) {
    return bake('stairs|' + (isTop ? 1 : 0), function () {
      var img = shell(CELL, MAT.concrete(0x6e6a62, 401), MAT.concrete(0x5a5650, 403), 0x55514a, 405);
      withObjects(img, function (L) {

        for (var s = 0; s < 8; s++) { var sx = 8 + s * 6, sy = INNER - 4 - (s + 1) * 14; box(L, sx, sy + 4, 8, 6 + (INNER - 4 - (sy + 10)), 0x7a766e, 3, { seed: 410 + s }); }
        rod(L, 8, INNER - 26, 56, 10, 0.8, 0x8a5a30, 0);
        if (isTop) { box(L, 40, 26, 14, 8, 0xd0b030, 0, { seed: 420, fill: function (i, j) { if (j > 0 && (i + j) % 4 < 2) return [30, 28, 24]; } }); }
      });
      return R.bake(img);
    });
  }

  var SKY = [[0, [44, 40, 56]], [40, [62, 50, 64]], [80, [92, 66, 66]], [120, [132, 90, 66]], [160, [168, 112, 70]], [176, [176, 120, 74]]];
  function skyColor(yArt) {
    for (var i = 1; i < SKY.length; i++) if (yArt <= SKY[i][0]) { var f = (yArt - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]); return R.lerpC(SKY[i - 1][1], SKY[i][1], f); }
    return SKY[SKY.length - 1][1];
  }
  function skyPix(fy, wx) { var c = skyColor(fy), n = (R.vnoise(wx * 0.03, fy * 0.08, 3) - 0.5) * 10 + R.fine(4) * 3; return [c[0] + n, c[1] + n * 0.8, c[2] + n * 0.6]; }
  function skyline(wx) { var bld = Math.floor(wx / 22), bh = 30 + Math.floor(R.hash(bld, 0, 7) * 50); return { bld: bld, has: R.hash(bld, 1, 7) < 0.75, bh: bh, jag: (R.vnoise(wx * 0.4, 0, 9) - 0.5) * 6 * (R.hash(bld, 2, 7) < 0.6 ? 1 : 0.2) }; }
  function outdoor(worldX) {
    return bake('out|' + worldX, function () {
      var img = new R.Img(CELL, H, R.SS), sky = 48, ground = INNER - 12, sil = ramp(0x2e2a30), gr = ramp(0x5a4e3e), er = ramp(0x4a3828);
      img.each(0, 0, CELL, H - 1e-6, function (fx, fy, xi, yi) {
        var wx = worldX * CELL + fx;
        if (fy >= INNER) { var j = fy - INNER; return T(er, (j < 0.7 ? 3.6 : 2.0 - j / SLAB * 0.6) + g(xi, yi, 15, 1)); }
        var gl = ground + (R.vnoise(wx * 0.15, 0, 12) - 0.5) * 2.4;
        if (fy >= gl) { var dg = fy - gl; return T(gr, 3.4 - dg * 0.22 + g(xi, yi, 11, 1)); }
        var sk = skyline(wx), top = ground - sk.bh + sk.jag;
        if (sk.has && fy > top) {
          var lx = ((wx % 22) + 22) % 22, t = 2 + (lx < 1.5 ? -0.8 : 0) + (fy - top < 1.2 ? 0.7 : 0) + R.fine(7) * 0.3;
          var haze = Math.max(0, Math.min(1, (ground - fy) / 70)) * 0.35; var c = R.lerpC(T(sil, t), skyColor(fy + sky), haze * 0.6);
          if ((Math.floor(wx) % 6) === 2 && (Math.floor(fy) % 8) === 3 && R.hash(Math.floor(wx) >> 2, Math.floor(fy) >> 3, 9) < 0.15) c = [190, 146, 84];
          return c;
        }
        return skyPix(fy + sky, wx);
      });
      for (var k = 0; k < 5; k++) { var rx = Math.floor(R.hash(worldX, k, 13) * (CELL - 6)) + 3; blob(img, rx, ground + 1 + (k & 1), 1.6 + (k & 1) * 1.2, 1.2 + (k & 1) * 0.5, 0x6a6052, 0, k); }
      for (k = 0; k < 7; k++) { var tx = R.hash(worldX, k, 17) * CELL, th = 2 + R.hash(worldX, k, 18) * 4; R.taper(img, tx, ground + 0.5, tx + 0.8, ground - th, 0.45, 0.1, function () { return [92, 88, 54]; }); }
      return R.bake(img);
    });
  }

  function skyCell(worldX, roofType) {
    return bake('sky|' + worldX + '|' + (roofType || ''), function () {
      var img = new R.Img(CELL, 48, R.SS);
      img.each(0, 0, CELL, 48 - 1e-6, function (fx, fy) { return skyPix(fy, worldX * CELL + fx); });
      if (roofType) {
        var L = new R.Img(CELL, 48, R.SS), rm = ramp(0x5e5a54);
        L.each(0, 40, CELL, 48 - 1e-6, function (fx, fy, xi, yi) { return T(rm, (fy < 40.7 ? 3.9 : fy > 46 ? 1 : 2.3 - (fy - 40) * 0.12) + g(xi, yi, 21, 0.9)); });
        var r = R.rng(worldX * 31 + 7);
        for (var k = 0; k < 3; k++) if (r() < 0.6) blob(L, 6 + r() * 52, 37, 5, 2.6, 0x8a7a5a, 0, k);
        if (roofType === 'command center' && (worldX % 2 === 1)) { rod(L, 30, 39, 30, 6, 0.6, 0x8a8a8a, 0); rod(L, 24, 14, 36, 10, 0.45, 0x8a8a8a, 0); rod(L, 26, 22, 34, 19, 0.45, 0x8a8a8a, 0); }
        if (roofType === 'power plant' && (worldX % 2 === 0)) { rod(L, 14, 39, 14, 16, 3, 0x5a5654, 0); }
        R.castShadow(img, L, 0, 0, 3, 2, 170); img.blit(L, 0, 0);
      }
      return R.bake(img);
    });
  }

  function scaffold(cells, stage) {
    return bake('scaf|' + cells + '|' + stage, function () {
      var W = cells * CELL, L = new R.Img(W, INNER, R.SS), lv = Math.max(1, Math.min(4, stage + 1)), y;
      for (var px = 8; px < W; px += 40) rod(L, px, INNER - 2, px, INNER - 2 - lv * 28, 1, 0x8a8a80, 0);
      for (var k = 1; k <= lv; k++) { y = INNER - 2 - k * 28; rod(L, 8, y, Math.min(W - 8, 8 + Math.floor((W - 16) / 40) * 40), y, 1, 0x8a8a80, 0); box(L, 10, y - 1, W - 20, 3, 0x9a7a4a, 2, { seed: 600 + k }); }
      for (k = 0; k < cells; k++) box(L, 20 + k * 64, INNER - 10, 14, 8, 0x8a6a44, 3, { seed: 610 + k });
      return R.bake(L);
    });
  }

  var PROPS = [
    { id: 'front-door', kind: 'door', f: 0, x: -1, footprint: [[0, -1]], cover: 'full', canEnter: false, layer: 'back', note: 'barricaded front door at the surface entrance' },
    { id: 'woodpile', kind: 'woodpile', f: 0, x: 15, footprint: [[0, 15]], cover: 'half', canEnter: false, layer: 'back', note: 'firewood stack; survivors carry wood from here to the power plant' }
  ];
  function door(rattle) {
    return bake('door|' + rattle, function () {
      var img = new R.Img(CELL, INNER, R.SS), L = img, wall = MAT.concrete(0x6a665e, 501);
      L.each(44, 20, CELL, INNER - 1e-6, function (fx, fy, x, y) { var c = wall(x, y), k = fx < 45.2 ? 1.18 : 1; return [c[0] * k, c[1] * k, c[2] * k]; });
      L.each(40, 18, CELL, 22 - 1e-6, function (fx, fy, x, y) { return T(ramp(0x5e5a54), fy < 18.7 ? 3.9 : 2.2 - (fy - 18) * 0.2 + g(x, y, 504, 0.5)); });
      box(L, 46, 40, 16, 84, 0x3a3430, 2, { seed: 502 });
      var dx = rattle ? [0, 1, -1, 1][rattle % 4] : 0, wood = 0x8a6a44;
      [[44, 52, 64, 60], [44, 78, 64, 70], [44, 96, 64, 104], [43, 64, 64, 88]].forEach(function (p, k) { rod(L, p[0] + (k & 1 ? dx : -dx), p[1], p[2], p[3], 2.2, wood + k * 0x040302, 0); });
      box(L, 30, 112, 34, 8, 0x6a6a5a, 3, { seed: 503 }); for (var k = 0; k < 4; k++) blob(L, 32 + k * 8, 106 - (k & 1) * 2, 4.5, 3, 0x8a7a5a, 0, k);
      for (k = 0; k < 6; k++) { var bx = 30 + k * 6; L.set(bx, 100, [140, 140, 140]); L.set(bx + 1, 99, [100, 100, 100]); L.set(bx + 2, 100, [140, 140, 140]); L.set(bx + 3, 101, [100, 100, 100]); }
      return R.bake(img);
    });
  }
  function woodpile() {
    return bake('woodpile', function () {
      var img = new R.Img(CELL, INNER, R.SS);
      for (var row = 0; row < 4; row++) for (var k = 0; k < 6 - row; k++) { var cx = 14 + k * 7 + row * 3.5, cy = INNER - 5 - row * 6; blob(img, cx, cy, 3.4, 3.2, 0x8a6a44, 0, row * 7 + k); img.set(Math.round(cx), Math.round(cy), [180, 150, 100]); }
      rod(img, 56, INNER - 2, 54, INNER - 24, 0.8, 0x6a4a2a, 0); blob(img, 54, INNER - 25, 2.5, 1.5, 0x8a8a8a, 0, 2);
      blob(img, 55, INNER - 4, 5, 3, 0x7a5a3a, 0, 5);
      return R.bake(img);
    });
  }

  function loopOffset(loop, uid) { return (uid * 977 + loop.id.length * 131) % loop.period; }

  function loopState(loop, tMs, uid) {
    var t = tMs + loopOffset(loop, uid || 0), k = Math.floor(t / loop.period), local = t - k * loop.period;
    var active = local < loop.active, fr = active ? Math.min(loop.frames - 1, Math.floor(local / loop.active * loop.frames)) : -1;
    return { active: active, frame: fr, fired: k + (active ? 1 : 0), local: local };
  }
  function loopFrame(loopId, i) {
    return bake('loop|' + loopId + '|' + i, function () { return R.bake(drawLoop(loopId, i)); });
  }
  function drawLoop(id, i) {
    var L, x, y, k;
    switch (id) {
      case 'radar-sweep': {
        L = new R.Img(18, 15, R.SS); var a = i / 8 * Math.PI * 2, cx = 9, cy = 7.5;
        for (y = 0; y < 15; y++) for (x = 0; x < 18; x++) { var dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.sqrt(dx * dx + dy * dy); if (d > 7) continue; var ang = Math.atan2(dy, dx), diff = ((a - ang) % (2 * Math.PI) + 4 * Math.PI) % (2 * Math.PI); var c = (y & 1) ? [22, 44, 28] : [28, 56, 34]; if (Math.abs(d - 4) < 0.5 || Math.abs(d - 6.6) < 0.4) c = [50, 100, 60]; if (diff < 0.5) c = [140, 240, 150]; else if (diff < 1.2) c = [70, 150, 84]; L.set(x, y, c); }
        L.set(12, 4, i >= 2 && i <= 4 ? [220, 255, 220] : [60, 120, 70]); return L; }
      case 'map-pin-blink': L = new R.Img(5, 5, R.SS); R.ellipse(L, 2.5, 2.5, 2.5, 2.5, function (x, y, nx, ny) { return nx * nx + ny * ny < 0.3 ? [255, 120, 100] : i === 0 ? [230, 60, 50] : [200, 50, 40]; }); return L;
      case 'iv-drip': L = new R.Img(5, 10, R.SS); for (y = 0; y < 10; y++) { L.set(0, y, [200, 210, 210]); L.set(4, y, [150, 160, 160]); } L.set(1, 9, [190, 200, 200]); L.set(2, 9, [190, 200, 200]); L.set(3, 9, [190, 200, 200]);
        var dy2 = [1, 2, 5, 8][i]; L.set(2, dy2, [170, 210, 240]); if (i < 2) L.set(2, dy2 + 1, [170, 210, 240]); if (i === 3) { L.set(1, 8, [170, 210, 240]); L.set(3, 8, [170, 210, 240]); } return L;
      case 'heart-monitor': L = new R.Img(18, 10, R.SS); for (y = 0; y < 10; y++) for (x = 0; x < 18; x++) L.set(x, y, (y & 1) ? [22, 44, 28] : [28, 56, 34]);
        var head = i * 3; for (x = 0; x < 18; x++) { var age = (head - x + 18) % 18, yy = 6; var rel = (x - head + 18) % 18; if (rel === 15) yy = 1; else if (rel === 16) yy = 8; else if (rel === 14) yy = 4; if (age < 12) L.set(x, yy, age < 2 ? [190, 255, 190] : [80, 170, 90]); } return L;
      case 'flywheel-spin': L = new R.Img(23, 23, R.SS); R.ellipse(L, 11.5, 11.5, 11, 11, function (x, y, nx, ny) { var a2 = Math.atan2(ny, nx) - i * Math.PI / 8, sp = Math.abs(Math.sin(a2 * 2)); var r2 = Math.sqrt(nx * nx + ny * ny); if (r2 > 0.86) return [70, 70, 68]; if (r2 < 0.2) return [120, 120, 116]; return sp < 0.25 ? [110, 110, 106] : [46, 46, 44]; }); return L;
      case 'fuse-sparks': L = new R.Img(26, 14, R.SS); var rr = R.rng(9 + i * 5); for (k = 0; k < 10 - i * 2; k++) { var sx = 13 + (rr() - 0.5) * (8 + i * 8), sy = 2 + rr() * (4 + i * 3); L.set(sx, sy, rr() < 0.5 ? [255, 240, 160] : [255, 180, 60]); if (i < 2) L.set(sx + 1, sy, [255, 255, 220]); } return L;
      case 'chimney-smoke': L = new R.Img(18, 30, R.SS); var py = 26 - i * 4, pr = 2.5 + i * 0.9, sh = [[150, 146, 140], [130, 126, 122], [112, 108, 106]][Math.min(2, i >> 1)]; R.ellipse(L, 9 + i * 0.6, py, pr, pr * 0.8, function (x, y) { return R.hash(x, y, i) < (i > 3 ? 0.5 : 0.9) ? sh : null; }); return L;
      case 'leaf-sway': L = new R.Img(50, 20, R.SS); var off = [0, 1, -1][i]; for (k = 0; k < 6; k++) { var px = 6 + k * 8 - 2 + off; blobInto(L, px - 2, 9, 3, 2, 0x4e8a34, k); blobInto(L, px + 2 + off, 11, 3, 2, 0x5a9a3a, k + 9); } return L;
      case 'pipe-drip': L = new R.Img(5, 18, R.SS); y = [2, 8, 15][i]; L.set(2, y, [160, 200, 230]); L.set(2, y + 1, [120, 170, 210]); if (i === 2) { L.set(1, 16, [160, 200, 230]); L.set(3, 16, [160, 200, 230]); } return L;
      case 'bulb-flicker': L = new R.Img(9, 8, R.SS); var on = [false, true, false, false, true][i]; R.ellipse(L, 4.5, 4, 3, 3, function (x, y, nx, ny) { return on ? (nx < 0 && ny < 0 ? [255, 250, 220] : [250, 220, 140]) : (nx < 0 && ny < 0 ? [120, 110, 90] : [80, 72, 60]); }); return L;
      case 'sleeper-breath': L = new R.Img(18, 8, R.SS); var up = [0, 1, 1, 0][i]; R.ellipse(L, 5, 4 - up, 4.5, 3, function (x, y, nx, ny) { return ny < -0.3 ? [60, 40, 30] : [200, 150, 120]; }); for (x = 9; x < 18; x++) for (y = 5 - up; y < 8; y++) L.set(x, y, y === 5 - up ? [140, 110, 90] : [122, 74, 58]); return L;
      case 'work-lamp-sway': L = new R.Img(28, 16, R.SS); var tilt = [0, 2, -1, 1][i], lit = i !== 2; R.capsule(L, 10, 12, 14 + tilt, 4, 4, function () { return OUT; }); R.capsule(L, 10, 12, 14 + tilt, 4, 3, function (x, y, nx, ny) { return lit ? (nx < 0 ? [255, 240, 180] : [230, 200, 120]) : [90, 86, 70]; }); return L;
      case 'dust-trickle': L = new R.Img(10, 60, R.SS); for (k = 0; k < 6; k++) { y = (i * 12 + k * 9) % 60; L.set(3 + (k % 3), y, [150, 130, 100]); } if (i === 4) for (x = 1; x < 9; x++) L.set(x, 59, [120, 100, 80]); return L;
      case 'broken-sparks': { L = new R.Img(16, 22, R.SS); var sr = R.rng(41 + i * 7), n = [9, 7, 4, 2][i];
        if (i === 0) R.ellipse(L, 7, 2, 2.2, 2.2, function (x, y, nx, ny) { var q = nx * nx + ny * ny; return [255, 250 - q * 40, 210 - q * 120, (1 - q * 0.7) * 255]; });
        for (k = 0; k < n; k++) { var ang = 0.3 + sr() * 2.5, sp = 3 + sr() * 7 + i * 3, x0 = 7 + Math.cos(ang) * (sp - 3), y0 = 2 + Math.sin(ang) * (sp - 3) + i * i * 0.8, x1 = 7 + Math.cos(ang) * sp, y1 = 2 + Math.sin(ang) * sp + i * i * 0.9;
          R.capsule(L, x0, y0, x1, y1, 0.32, function (xx, yy, ox, oy, t) { return [255, 220 - t * 70, 120 - t * 80, (0.55 + t * 0.45) * 255]; }); }
        return L; }
      case 'broken-smoke': { L = new R.Img(24, 40, R.SS); var pY = 36 - i * 5.5, pr = 2.6 + i * 1.1, al = [0.35, 0.42, 0.4, 0.33, 0.24, 0.14][i];
        R.ellipse(L, 12 + Math.sin(i * 0.9) * 2.5, pY, pr, pr * 0.85, function (x, y, nx, ny) { var q = nx * nx + ny * ny, n2 = R.vnoise(R.SC.fx * 0.7 + i, R.SC.fy * 0.7, 5); return [96, 94, 96, Math.max(0, (1 - q) * al * (0.6 + n2 * 0.8)) * 255]; });
        if (i > 1) R.ellipse(L, 12 - Math.sin(i) * 3, pY + 8, pr * 0.6, pr * 0.5, function (x, y, nx, ny) { var q = nx * nx + ny * ny; return [100, 98, 100, (1 - q) * al * 0.6 * 255]; });
        return L; }
    }
    return new R.Img(1, 1, R.SS);
  }
  function blobInto(L, cx, cy, rx, ry, base, s) { var rm = ramp(base); R.ellipse(L, cx, cy, rx + 1, ry + 1, function () { return OUT; }); R.ellipse(L, cx, cy, rx, ry, function (x, y, nx, ny) { return T(rm, R.toneFor(nx, ny, g(x, y, s, 0.6))); }); }

  var CELL_LOOPS = {
    dug: [{ id: 'dust-trickle', x: 40, y: 4, w: 10, h: 60, period: 110000, active: 1500, frames: 5, note: 'a trickle of dust and pebbles falls from the timber ceiling about every 2 minutes (per cell, offset so cells do not fire together)' }]
  };

  var DOOR_PASS = { id: 'door-zombie-pass', period: 75000, active: 14000, zombies: 3, note: 'every 75 s (TEAM PROPOSAL), 3 zombies shuffle in from the left, push on the barricade (boards rattle), then wander off. Art only; held while a real wave is live' };
  function doorPassActors(local) {

    var out = [], bang = 4000;
    for (var z = 0; z < DOOR_PASS.zombies; z++) {
      var hz = function (k) { return R.hash(z, k, 4242); };
      var delay = z * 900 + Math.round(hz(1) * 500), t = local - delay; if (t < 0) continue;
      var walkIn = Math.round(5000 * (0.85 + hz(2) * 0.35)), phase = Math.round(hz(3) * 56), bangPh = Math.round(hz(4) * 220), back = 0.07 + hz(5) * 0.05;
      var stopX = 40 - z * 46, startX = -560 - z * 40, x, anim, facing = 1, dist;
      if (t < walkIn) { x = startX + (stopX - startX) * t / walkIn; anim = 'zwalk'; dist = x - startX + phase; }
      else if (t < walkIn + bang) { x = stopX; anim = 'zbang'; dist = 0; }
      else { var tt = t - walkIn - bang; x = stopX - tt * back; anim = 'zwalk'; facing = -1; dist = tt * back + phase; }
      out.push({ dx: Math.round(x), anim: anim, dist: dist, t: t + bangPh, facing: facing, banging: anim === 'zbang', look: 'Z' + (z % 4) });
    }
    return out;
  }

  return { rockAt: rockAt, ART_SCALE: A, CELL_ART: CELL, INNER_ART: INNER, SLAB_ART: SLAB, DESIGNS: DESIGNS, ROOM_TYPES: ROOM_TYPES, designFor: designFor,
    room: room, BROKEN_LOOPS: BROKEN_LOOPS, brokenLoopPos: brokenLoopPos, STRATA: STRATA, cutEdge: cutEdge, rock: rock, dug: dug, stairs: stairs, outdoor: outdoor, skyCell: skyCell,
    PROPS: PROPS, scaffold: scaffold, door: door, woodpile: woodpile, loopState: loopState, loopFrame: loopFrame, loopOffset: loopOffset,
    CELL_LOOPS: CELL_LOOPS, DOOR_PASS: DOOR_PASS, doorPassActors: doorPassActors, _cache: bakeCache, _withObjects: withObjects, _box: box };
});

