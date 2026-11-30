(function (root, factory) {

  if (typeof module === 'object' && module.exports) { module.exports = factory(2); module.exports.For = factory; }
  else { root.DWRaster = factory(2); root.DWRasterFor = factory; }
})(typeof self !== 'undefined' ? self : this, function (art) {
  'use strict';
  var LX = -0.7071, LY = -0.7071, ART = art || 2, SS = ART * 4, DS = SS / ART;

  var SC = { sx: 0, sy: 0, fx: 0, fy: 0, dx: 0, dy: 0 };

  function Img(w, h, S) { this.S = S || 1; this.w = w; this.h = h; this.W = Math.round(w * this.S); this.H = Math.round(h * this.S); this.d = new Uint8ClampedArray(this.W * this.H * 4); }
  Img.prototype.sp = function (sx, sy, c) {
    if (sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return; var i = (sy * this.W + sx) * 4, d = this.d, a = c.length > 3 ? c[3] : 255;
    if (a >= 255) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    if (a <= 0) return; var da = d[i + 3], oa = a + da * (255 - a) / 255;
    d[i] = (c[0] * a + d[i] * da * (255 - a) / 255) / oa; d[i + 1] = (c[1] * a + d[i + 1] * da * (255 - a) / 255) / oa; d[i + 2] = (c[2] * a + d[i + 2] * da * (255 - a) / 255) / oa; d[i + 3] = oa;
  };
  Img.prototype.salpha = function (sx, sy) { return sx < 0 || sy < 0 || sx >= this.W || sy >= this.H ? 0 : this.d[(sy * this.W + sx) * 4 + 3]; };

  Img.prototype.each = function (x0, y0, x1, y1, fn) {
    var S = this.S, a = Math.max(0, Math.floor(x0 * S)), b = Math.max(0, Math.floor(y0 * S)), c = Math.min(this.W - 1, Math.ceil(x1 * S)), e = Math.min(this.H - 1, Math.ceil(y1 * S));
    for (var sy = b; sy <= e; sy++) for (var sx = a; sx <= c; sx++) {
      var fx = (sx + 0.5) / S, fy = (sy + 0.5) / S; SC.sx = sx; SC.sy = sy; SC.fx = fx; SC.fy = fy; SC.dx = Math.floor(sx * ART / S); SC.dy = Math.floor(sy * ART / S);
      var col = fn(fx, fy, Math.floor(fx), Math.floor(fy)); if (col) this.sp(sx, sy, col);
    }
  };
  Img.prototype.set = function (x, y, c) { var S = this.S; x = Math.floor(x); y = Math.floor(y); for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) this.sp(x * S + i, y * S + j, c); };
  Img.prototype.rect = function (x, y, w, h, c) { this.each(x, y, x + w - 1e-6, y + h - 1e-6, function (fx, fy, xi, yi) { return fx >= x && fx < x + w && fy >= y && fy < y + h ? (typeof c === 'function' ? c(xi, yi, xi - x, yi - y, fx, fy) : c) : null; }); };
  Img.prototype.alpha = function (x, y) { var S = this.S; return this.salpha(Math.floor(x * S + S / 2), Math.floor(y * S + S / 2)); };
  Img.prototype.get = function (x, y) { var S = this.S, sx = Math.floor(x * S + S / 2), sy = Math.floor(y * S + S / 2); if (sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return null; var i = (sy * this.W + sx) * 4; return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]]; };

  Img.prototype.shadeS = function (sx, sy, k) { if (sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return; var i = (sy * this.W + sx) * 4, d = this.d; if (!d[i + 3]) return; d[i] = d[i] * k / 256; d[i + 1] = d[i + 1] * k / 256; d[i + 2] = d[i + 2] * k / 256; };
  Img.prototype.shade = function (x, y, k) { var S = this.S; for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) this.shadeS(Math.floor(x) * S + i, Math.floor(y) * S + j, k); };
  Img.prototype.mixS = function (sx, sy, c, a) {
    if (sx < 0 || sy < 0 || sx >= this.W || sy >= this.H) return; var i = (sy * this.W + sx) * 4, d = this.d; if (!d[i + 3]) return;
    d[i] = d[i] + (c[0] - d[i]) * a; d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a; d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a; };
  Img.prototype.mix = function (x, y, c, a256) { var S = this.S; for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) this.mixS(Math.floor(x) * S + i, Math.floor(y) * S + j, c, a256 / 256); };
  Img.prototype.clone = function () { var o = new Img(this.w, this.h, this.S); o.d.set(this.d); return o; };
  Img.prototype.blit = function (src, ox, oy) {
    var S = this.S, bx = Math.round(ox * S), by = Math.round(oy * S), s = src.d;
    for (var y = 0; y < src.H; y++) for (var x = 0; x < src.W; x++) { var i = (y * src.W + x) * 4; if (s[i + 3]) this.sp(bx + x, by + y, [s[i], s[i + 1], s[i + 2], s[i + 3]]); }
  };

  function hash(x, y, s) {
    var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, s) { return vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.15; }
  function fine(s) { return hash(SC.dx, SC.dy, s) - 0.5; }

  function hex(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

  function ramp(h) {
    var c = typeof h === 'number' ? hex(h) : h;
    return [
      [clamp(c[0] * 0.40 + 4), clamp(c[1] * 0.42 + 6), clamp(c[2] * 0.50 + 16)],
      [clamp(c[0] * 0.66 + 2), clamp(c[1] * 0.67 + 3), clamp(c[2] * 0.73 + 9)],
      [c[0], c[1], c[2]],
      [clamp(c[0] * 1.15 + 12), clamp(c[1] * 1.12 + 9), clamp(c[2] * 1.04 + 3)],
      [clamp(c[0] * 1.28 + 28), clamp(c[1] * 1.24 + 23), clamp(c[2] * 1.12 + 12)]
    ];
  }
  function tone(rm, t) { if (!(t > 0)) return rm[0]; if (t >= 4) return rm[4]; var i = Math.floor(t), f = t - i, a = rm[i], b = rm[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function lerpC(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  var MIRROR = { on: false };

  function toneFor(nx, ny, grain, bias) {
    if (MIRROR.on) nx = -nx;
    var q = nx * nx + ny * ny, nz = Math.sqrt(Math.max(0, 1 - q));
    var lit = (nx * LX + ny * LY) * 0.85 + nz * 0.4;
    var t = 1.6 + lit * 1.6 + (grain || 0) + (bias || 0) - (q > 0.8 ? (q - 0.8) * 2.5 : 0);
    return t < 0 ? 0 : t > 4 ? 4 : t;
  }

  function ellipse(img, cx, cy, rx, ry, fill) {
    img.each(cx - rx, cy - ry, cx + rx, cy + ry, function (fx, fy, xi, yi) { var nx = (fx - cx) / rx, ny = (fy - cy) / ry; return nx * nx + ny * ny <= 1 ? fill(xi, yi, nx, ny) : null; });
  }
  function capsule(img, x0, y0, x1, y1, r, fill) {
    var dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
    img.each(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, function (px, py, xi, yi) {
      var t = ((px - x0) * dx + (py - y0) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var ox = px - (x0 + t * dx), oy = py - (y0 + t * dy); return ox * ox + oy * oy <= r * r ? fill(xi, yi, ox / r, oy / r, t) : null;
    });
  }

  function taper(img, x0, y0, x1, y1, r0, r1, fill) {
    var dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9, rm = Math.max(r0, r1);
    img.each(Math.min(x0, x1) - rm, Math.min(y0, y1) - rm, Math.max(x0, x1) + rm, Math.max(y0, y1) + rm, function (px, py, xi, yi) {
      var t = ((px - x0) * dx + (py - y0) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; var r = r0 + (r1 - r0) * t;
      var ox = px - (x0 + t * dx), oy = py - (y0 + t * dy); return ox * ox + oy * oy <= r * r ? fill(xi, yi, ox / r, oy / r, t) : null;
    });
  }
  function poly(img, pts, fill) {
    var minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    pts.forEach(function (p) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); });
    img.each(minX, minY, maxX, maxY, function (px, py, xi, yi) {
      var inside = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > py) !== (b[1] > py) && px < a[0] + (py - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) inside = !inside; }
      return inside ? fill(xi, yi, (px - minX) / Math.max(1e-6, maxX - minX), (py - minY) / Math.max(1e-6, maxY - minY)) : null;
    });
  }
  function line(img, x0, y0, x1, y1, c, w) { capsule(img, x0 + 0.5, y0 + 0.5, x1 + 0.5, y1 + 0.5, (w || 0.6) / 2, function () { return c; }); }

  function castShadow(dst, src, ox, oy, dx, dy, k) {
    var S = dst.S, bx = Math.round((ox + dx) * S), by = Math.round((oy + dy) * S);
    for (var y = 0; y < src.H; y++) for (var x = 0; x < src.W; x++) { var a = src.d[(y * src.W + x) * 4 + 3]; if (a) dst.shadeS(bx + x, by + y, 256 - (256 - k) * a / 255); }
  }

  function glow(img, cx, cy, r, col, strength) {
    img.each(cx - r, cy - r, cx + r, cy + r, function (fx, fy) { var d = Math.sqrt((fx - cx) * (fx - cx) + (fy - cy) * (fy - cy)) / r; if (d < 1) img.mixS(SC.sx, SC.sy, col, (1 - d) * (1 - d) * strength / 256); return null; });
  }

  function bake(img) {
    var f = img.S / ART, W = Math.round(img.w * ART), H = Math.round(img.h * ART), o = new Img(W, H, 1), s = img.d, d = o.d, n = f * f;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var r = 0, g = 0, b = 0, a = 0;
      for (var j = 0; j < f; j++) { var row = ((y * f + j) * img.W + x * f) * 4; for (var i = 0; i < f; i++) { var k = row + i * 4, al = s[k + 3]; if (al) { r += s[k] * al; g += s[k + 1] * al; b += s[k + 2] * al; a += al; } } }
      var di = (y * W + x) * 4;
      if (a) { d[di] = Math.round(r / a); d[di + 1] = Math.round(g / a); d[di + 2] = Math.round(b / a); d[di + 3] = Math.round(a / n); }
    }
    return o;
  }
  function flipX(img) { var o = new Img(img.w, img.h, img.S); for (var y = 0; y < img.H; y++) for (var x = 0; x < img.W; x++) { var si = (y * img.W + x) * 4, di = (y * img.W + (img.W - 1 - x)) * 4; for (var k = 0; k < 4; k++) o.d[di + k] = img.d[si + k]; } return o; }
  function stats(img) {
    var zero = 0, full = 0, part = 0; for (var i = 3; i < img.d.length; i += 4) { var a = img.d[i]; if (a === 0) zero++; else if (a === 255) full++; else part++; }
    return { transparent: zero, opaque: full, partial: part };
  }
  return { Img: Img, SS: SS, ART: ART, DS: DS, SC: SC, hash: hash, rng: rng, vnoise: vnoise, fbm: fbm, fine: fine, hex: hex, ramp: ramp, tone: tone, lerpC: lerpC, toneFor: toneFor,
    ellipse: ellipse, capsule: capsule, taper: taper, poly: poly, line: line, castShadow: castShadow, glow: glow, bake: bake, flipX: flipX, stats: stats,
    LIGHT: { x: LX, y: LY, note: 'upper left, about 45 degrees' }, MIRROR: MIRROR };
});

