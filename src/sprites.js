(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./raster.js')); module.exports.For = factory; }
  else { root.DWSprites = factory(root.DWRaster); root.DWSpritesFor = factory; }
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  var FW = 72, FH = 88, FOOT_Y = 85, CX = 36;

  var VARIANTS = [
    { name: 'V0 hoodie, beanie',      skin: 0xc68c62, hair: 0x3a2a1e, hairStyle: 'beanie', hat: 0x7a3b2e, top: 0x5f6b4a, sleeve: 'long', hood: true, pants: 0x46536e, shoes: 0x3b2e24, patch: 0xa58a5a },
    { name: 'V1 jacket, ponytail',    skin: 0xe0b08c, hair: 0x8a5a2b, hairStyle: 'ponytail', top: 0x7b4a36, sleeve: 'long', under: 0xb8ab8c, pants: 0x6a6450, shoes: 0x2e2a26, patch: 0x50607a, kneeRip: true },
    { name: 'V2 vest, cap, beard',    skin: 0x8d5a3b, hair: 0x1e1a18, hairStyle: 'cap', hat: 0x9a7b3e, top: 0x8f8a78, sleeve: 'short', vest: 0x4f4a3a, pants: 0x3e4a5c, shoes: 0x4a3a2a, patch: 0x7a3030, beard: true },
    { name: 'V3 t-shirt, short hair', skin: 0xf0c8a4, hair: 0xb89a5a, hairStyle: 'short', top: 0x8a4a4a, sleeve: 'short', pants: 0x5a5a5e, shoes: 0x2a2624, patch: 0x5f7a4a, kneeRip: true },
    { name: 'V4 coat, bandana',       skin: 0x6b4630, hair: 0x141210, hairStyle: 'bandana', hat: 0x9a3a3a, top: 0x4a4e58, sleeve: 'long', coat: true, pants: 0x6e5a40, shoes: 0x2a2420, patch: 0x9a8a5a },
    { name: 'V5 flannel, long hair',  skin: 0xd49a70, hair: 0x5a2e1a, hairStyle: 'long', top: 0x3f5a72, sleeve: 'long', check: 0x2c3e52, pants: 0x4a4038, shoes: 0x3a3028, patch: 0xb09060 }
  ];
  var ZOMBIE = { name: 'Z0 shambler', skin: 0x8a9a72, hair: 0x3a3a2e, hairStyle: 'messy', top: 0x6a645a, sleeve: 'short', pants: 0x4a4e52, shoes: 0x3a342e, patch: null, zombie: true };

  var ZOMBIES = [ZOMBIE,
    { name: 'Z1 torn shirt, bald',   skin: 0x7e8f6e, hair: 0x2e2e26, hairStyle: 'short', top: 0x8a8070, sleeve: 'long', pants: 0x3a3a3e, shoes: 0x2a2622, patch: null, zombie: true },
    { name: 'Z2 hoodie, long hair',  skin: 0x96a07a, hair: 0x4a3a2a, hairStyle: 'long', top: 0x4a5258, sleeve: 'long', hood: true, pants: 0x5a5040, shoes: 0x3a3028, patch: null, zombie: true },
    { name: 'Z3 overalls, cap',      skin: 0x87966c, hair: 0x2a2418, hairStyle: 'cap', hat: 0x5a4a32, top: 0x6e6a4a, sleeve: 'short', vest: 0x3e4a5a, pants: 0x3e4a5a, shoes: 0x2e2a24, patch: null, zombie: true }];

  var ZPOSE = [{ hunch: 0, lean: 0, arm: 0, head: 0, stride: 1 }, { hunch: 1, lean: 0.05, arm: -0.35, head: 0.08, stride: 0.8 },
    { hunch: -1, lean: -0.04, arm: 0.12, head: -0.06, stride: 1.2 }, { hunch: 2, lean: 0.08, arm: -0.7, head: 0.14, stride: 0.7 }];

  var ANIMS = {
    idle:  { frames: 4, msPerFrame: 450 },
    walk:  { frames: 8, pxPerFrame: 11 },
    carry: { frames: 8, pxPerFrame: 9 },
    work:  { frames: 6, msPerFrame: 160 },
    zwalk: { frames: 8, pxPerFrame: 7 },
    zbang: { frames: 4, msPerFrame: 220 },
    freak: { frames: 6, msPerFrame: 110 }
  };
  function pose(anim, i) {
    var n = ANIMS[anim].frames, ph = 2 * Math.PI * i / n, s = Math.sin(ph), c = Math.cos(ph);
    var P = { bob: 0, lean: 0, thighF: 0, kneeF: 0.05, thighB: 0, kneeB: 0.05, armF: [0.15, 0.25], armB: [-0.1, 0.2], head: 0, carry: false, tool: null, hunch: 0, open: 0.6 };
    if (anim === 'idle') { P.bob = (i === 1 || i === 2) ? 0.5 : 0; P.armF = [0.1, 0.18 + (i === 2 ? 0.05 : 0)]; P.armB = [-0.06, 0.14]; P.thighF = 0.06; P.thighB = -0.06; P.head = i === 3 ? 0.04 : 0; P.open = 0.5; }
    else if (anim === 'walk' || anim === 'carry') {
      var amp = anim === 'carry' ? 0.38 : 0.48;
      P.thighF = amp * s; P.thighB = -amp * s; P.kneeF = 0.1 + 0.55 * Math.max(0, -c); P.kneeB = 0.1 + 0.55 * Math.max(0, c);
      P.bob = Math.abs(s) > 0.7 ? 0 : 1; P.lean = anim === 'carry' ? 0.03 : 0.06;
      if (anim === 'walk') { P.armF = [-0.45 * s, 0.35 + 0.2 * Math.max(0, -s)]; P.armB = [0.45 * s, 0.35 + 0.2 * Math.max(0, s)]; P.open = 0.7; }
      else { P.carry = true; P.armF = [0.95, 0.75]; P.armB = [0.85, 0.85]; P.open = 0.3; }
    } else if (anim === 'work') {
      var up = [0.2, 1.4, 2.5, 2.6, 0.9, 0.5][i];
      P.armF = [up, up > 2 ? -0.6 : up > 1 ? 1.1 : 0.5]; P.armB = [0.75, 0.9]; P.lean = i === 4 ? 0.1 : 0.05; P.bob = i === 4 ? 1 : 0; P.tool = 'hammer'; P.thighF = 0.12; P.thighB = -0.1; P.kneeF = 0.15; P.kneeB = 0.15; P.open = 0.9;
    } else if (anim === 'zwalk') {
      P.thighF = 0.34 * s; P.thighB = -0.22 * s; P.kneeF = 0.1 + 0.35 * Math.max(0, -c); P.kneeB = 0.05;
      P.bob = s > 0.3 ? 1 : 0; P.lean = 0.16; P.hunch = 2; P.armF = [1.35 + 0.08 * s, 0.1]; P.armB = [1.25 - 0.08 * s, 0.15]; P.head = 0.18; P.open = 1;
    } else if (anim === 'zbang') {
      var push = [0, 2, 3, 1][i];
      P.lean = 0.2 + push * 0.02; P.hunch = 2; P.armF = [1.5, -0.1 + push * 0.03]; P.armB = [1.42, 0]; P.head = 0.22; P.thighF = 0.15; P.thighB = -0.25; P.open = 1;
    }
    else if (anim === 'freak') {
      var jit = [0, 1, -1, 1, 0, -1][i];
      P.lean = -0.1 + jit * 0.025; P.bob = i % 2; P.armF = [2.0 + jit * 0.1, 1.0 - jit * 0.08]; P.armB = [1.85 - jit * 0.1, 1.15]; P.head = -0.1 + jit * 0.06;
      P.thighF = 0.2 + jit * 0.06; P.thighB = -0.22; P.kneeF = 0.25; P.kneeB = 0.15; P.open = 1;
    }
    return P;
  }
  function zPose(P, anim, zi) {
    var o = ZPOSE[zi % ZPOSE.length]; P.hunch += o.hunch; P.lean += o.lean; P.head += o.head;
    P.armF = [P.armF[0] + o.arm, P.armF[1] + (o.arm < 0 ? 0.6 : 0)]; P.armB = [P.armB[0] + o.arm * 0.6, P.armB[1] + (o.arm < 0 ? 0.4 : 0)];
    if (anim === 'zwalk') { P.thighF *= o.stride; P.thighB *= o.stride; }
    return P;
  }

  var RAMPS = {}; function rp(h) { return RAMPS[h] || (RAMPS[h] = R.ramp(h)); }
  function edgeC(rm) { var c = rm[0], m = rm[1]; return [(c[0] + m[0]) * 0.42, (c[1] + m[1]) * 0.42, (c[2] + m[2]) * 0.42]; }
  var DIRT = [96, 80, 60];

  function drawFigure(v, P, opts) {
    opts = opts || {};
    var WPN = weaponKind(opts.weapon != null ? opts.weapon : opts.armed);
    var img = new R.Img(FW, FH, R.SS), seed = v.seed || 7;
    var rs = rp(v.skin), rh = rp(v.hair), rt = rp(v.top), rpn = rp(v.pants), rsh = rp(v.shoes);
    var rv = v.vest ? rp(v.vest) : null, rpa = v.patch != null ? rp(v.patch) : null, rhat = v.hat != null ? rp(v.hat) : null, rck = v.check ? rp(v.check) : null;
    var bob = P.bob, lean = P.lean, hx = CX + lean * 10, hipY = 49 + bob, shY = 25 + bob + P.hunch, cxT = CX + lean * 5;
    function dirt(c, s, amt) { var d = R.fbm(R.SC.fx * 0.45, R.SC.fy * 0.45, seed + s); if (d > 0.58) return R.lerpC(c, DIRT, Math.min(0.55, (d - 0.58) * (amt || 2.2))); return c; }

    function part(shape, args, rm, fillFn, edge) {
      var e = edge == null ? 0.35 : edge, ec = edgeC(rm), a = args.slice();
      if (e > 0) { if (shape === 'cap') R.capsule(img, a[0], a[1], a[2], a[3], a[4] + e, function () { return ec; }); else if (shape === 'tap') R.taper(img, a[0], a[1], a[2], a[3], a[4] + e, a[5] + e, function () { return ec; }); else R.ellipse(img, a[0], a[1], a[2] + e, a[3] + e, function () { return ec; }); }
      if (shape === 'cap') R.capsule(img, a[0], a[1], a[2], a[3], a[4], fillFn); else if (shape === 'tap') R.taper(img, a[0], a[1], a[2], a[3], a[4], a[5], fillFn); else R.ellipse(img, a[0], a[1], a[2], a[3], fillFn);
    }
    function cloth(rm, k, bias, extra) {
      return function (xi, yi, nx, ny, t) {
        var fold = Math.sin((t || 0) * 17 + R.vnoise(R.SC.fx * 0.7, R.SC.fy * 0.7, seed + k) * 5) * 0.28 * (1 - Math.abs(nx));
        var tn = R.toneFor(nx, ny, R.fine(seed + k) * 0.22 + fold, bias || 0), c = R.tone(rm, tn);
        if (rck && rm === rt && Math.floor(R.SC.fx * 0.9 + R.SC.fy * 0.25) % 3 === 0) c = R.lerpC(c, R.tone(rck, tn), 0.75);
        c = dirt(c, 31 + k);
        return extra ? extra(xi, yi, nx, ny, t, c, tn) : c;
      };
    }
    function skin(bias) { return function (xi, yi, nx, ny) { var tn = R.toneFor(nx, ny, R.fine(seed + 3) * 0.12, bias || 0); var c = R.tone(rs, tn); if (v.zombie) c = R.lerpC(c, [70, 84, 64], R.vnoise(R.SC.fx * 0.8, R.SC.fy * 0.8, 5) * 0.35); return c; }; }
    function legAt(thigh, knee) {
      var kx = hx - lean * 6, ky = hipY, knx = kx + 18 * Math.sin(thigh), kny = ky + 18 * Math.cos(thigh);
      var sa = thigh - knee, fx = knx + 17 * Math.sin(sa), fy = Math.min(FOOT_Y - 1, kny + 17 * Math.cos(sa));
      return [kx, ky, knx, kny, fx, fy];
    }
    function drawLeg(L, back) {
      var b = back ? -0.8 : 0;
      part('tap', [L[0], L[1], L[2], L[3], 4, 3.4], rpn, cloth(rpn, 11, b, function (xi, yi, nx, ny, t, c, tn) {
        if (!back && rpa && !v.kneeRip) { var pe = 0.62 + (R.vnoise(nx * 3 + 2, 0, seed + 97) - 0.5) * 0.12, pw = 0.5 + (R.vnoise(t * 9, 1, seed + 98) - 0.5) * 0.3; if (t > pe && t < 0.95 && Math.abs(nx) < pw) { var pc = R.tone(rpa, tn); if (Math.abs(nx) > pw - 0.1 && (Math.floor(t * 40) & 1)) return R.lerpC(pc, [220, 210, 180], 0.7); return pc; } }
        return c;
      }));
      part('tap', [L[2], L[3], L[4], L[5], 3.4, 3.0], rpn, cloth(rpn, 12, b, function (xi, yi, nx, ny, t, c, tn) {
        var hem = 0.84 + R.vnoise(R.SC.fx * 2.4, 3, seed + (back ? 9 : 8)) * 0.14;
        if (t > hem) return R.tone(rs, tn - 0.6 + b);
        if (v.kneeRip && !back && t < 0.2 && Math.abs(nx + 0.1) < 0.55) return R.lerpC(R.tone(rs, tn), [60, 40, 30], 0.2);
        if (v.kneeRip && !back && t < 0.24 && t >= 0.2) return R.tone(rpn, 0.6);
        if (back && t > 0.5 && t < 0.58 && nx < 0.25 && nx > -0.5) return R.tone(rpn, 0.4);
        return c;
      }));

      for (var q = 0; q < 4; q++) { var tx = L[4] - 2.2 + q * 1.3 + R.hash(q, 1, seed) * 0.6, ty = L[5] - 2.4; R.capsule(img, tx, ty, tx + 0.2, ty + 1.2 + R.hash(q, 2, seed) * 1.2, 0.28, function () { return R.tone(rpn, 1.2); }); }
      var fx = L[4], fy = Math.min(FOOT_Y - 2.2, L[5]);
      part('ell', [fx + 2, fy + 1, 4.6, 2.3], rsh, function (xi, yi, nx, ny) { var tn = R.toneFor(nx, ny * 0.7, R.fine(seed + 20) * 0.2, b); if (ny > 0.45) tn = 0.5; if (Math.abs(nx - 0.1) < 0.08 && ny < 0) tn += 1; return dirt(R.tone(rsh, tn), 40, 1.5); });
    }
    function armAt(ang) {
      var sx = cxT + 1, sy = shY, ex = sx + 13 * Math.sin(ang[0]), ey = sy + 13 * Math.cos(ang[0]);
      var fa = ang[0] + ang[1], hx2 = ex + 11.5 * Math.sin(fa), hy2 = ey + 11.5 * Math.cos(fa);
      return [sx, sy, ex, ey, hx2, hy2, fa];
    }
    function hand(x, y, ang, b) {
      var ux = Math.sin(ang), uy = Math.cos(ang), px = -uy, py = ux, sk = skin(b), ec = edgeC(rs), open = Math.max(0.65, P.open);
      var cx = x + ux * 1.5, cy = y + uy * 1.5;
      R.ellipse(img, cx, cy, 2.45, 2.2, function () { return ec; });
      R.ellipse(img, cx, cy, 2.1, 1.85, function (xi, yi, nx, ny) { var c = sk(xi, yi, nx, ny); return ny > 0.35 ? R.lerpC(c, [60, 40, 30], 0.12) : c; });
      var lens = [2.5, 3.0, 2.9, 2.2];
      for (var f = 0; f < 4; f++) {
        var spread = (f - 1.5) * 0.42 * open, fx0 = cx + ux * 1.5 + px * (f - 1.5) * 0.95, fy0 = cy + uy * 1.5 + py * (f - 1.5) * 0.95, len = lens[f];
        var dx = Math.sin(ang + spread), dy = Math.cos(ang + spread), kx = fx0 + dx * len * 0.55, ky = fy0 + dy * len * 0.55, curl = (1 - open) * 0.5;
        var dx2 = Math.sin(ang + spread + curl), dy2 = Math.cos(ang + spread + curl), tx2 = kx + dx2 * len * 0.45, ty2 = ky + dy2 * len * 0.45;
        R.capsule(img, fx0, fy0, kx, ky, 0.6, function () { return ec; }); R.capsule(img, kx, ky, tx2, ty2, 0.55, function () { return ec; });
        R.capsule(img, fx0, fy0, kx, ky, 0.44, sk); R.capsule(img, kx, ky, tx2, ty2, 0.4, sk);
        R.ellipse(img, tx2 - dx2 * 0.15, ty2 - dy2 * 0.15, 0.22, 0.22, function () { return R.tone(rs, 3.2); });
      }
      var bx = cx - px * 1.7 - ux * 0.3, by = cy - py * 1.7 - uy * 0.3, ta = ang - 1.3 * open, tl = 3.0;
      var tmx = bx + Math.sin(ta) * tl * 0.5, tmy = by + Math.cos(ta) * tl * 0.5, tex = tmx + Math.sin(ta + 0.35) * tl * 0.5, tey = tmy + Math.cos(ta + 0.35) * tl * 0.5;
      R.capsule(img, bx, by, tmx, tmy, 0.7, function () { return ec; }); R.capsule(img, tmx, tmy, tex, tey, 0.6, function () { return ec; });
      R.capsule(img, bx, by, tmx, tmy, 0.55, sk); R.capsule(img, tmx, tmy, tex, tey, 0.46, sk);
    }
    function handR2(x, y, ang, b) {
      var ux = Math.sin(ang), uy = Math.cos(ang), px = -uy, py = ux, sk = skin(b), ec = edgeC(rs);
      var cx = x + ux * 1.2, cy = y + uy * 1.2;
      R.ellipse(img, cx, cy, 2.0, 2.0, function () { return ec; });
      R.ellipse(img, cx, cy, 1.7, 1.6, sk);
      for (var f = 0; f < 4; f++) { var spread = (f - 1.5) * 0.17 * (0.4 + P.open), fx0 = cx + ux * 1.2 + px * (f - 1.5) * 0.65, fy0 = cy + uy * 1.2 + py * (f - 1.5) * 0.65, len = [1.9, 2.3, 2.2, 1.7][f];
        var dx = Math.sin(ang + spread), dy = Math.cos(ang + spread);
        R.capsule(img, fx0, fy0, fx0 + dx * len, fy0 + dy * len, 0.48, function () { return ec; });
        R.capsule(img, fx0, fy0, fx0 + dx * len, fy0 + dy * len, 0.34, sk); }
      var tx = cx - px * 1.4, ty = cy - py * 1.4, ta = ang - 0.9 * P.open;
      R.capsule(img, tx, ty, tx + Math.sin(ta) * 1.8, ty + Math.cos(ta) * 1.8, 0.5, function () { return ec; });
      R.capsule(img, tx, ty, tx + Math.sin(ta) * 1.8, ty + Math.cos(ta) * 1.8, 0.38, sk);
    }
    function drawArm(A, back) {
      var b = back ? -0.8 : 0, longS = v.sleeve === 'long';
      part('tap', [A[0], A[1], A[2], A[3], 3.1, 2.6], rt, cloth(rt, 21, b, function (xi, yi, nx, ny, t, c, tn) {
        if (!longS && t > 0.78 + R.vnoise(R.SC.fx * 3, R.SC.fy * 3, seed + 2) * 0.15) return R.tone(rs, tn + b);
        return c;
      }));
      if (longS) part('tap', [A[2], A[3], A[4], A[5], 2.6, 2.0], rt, cloth(rt, 22, b, function (xi, yi, nx, ny, t, c, tn) {
        if (t > 0.8 + R.vnoise(R.SC.fx * 3.1, R.SC.fy * 3.1, seed + 4) * 0.16) return R.tone(rs, tn + b);
        if (!back && rpa && t > 0.25 + (R.vnoise(nx * 4, 2, seed + 99) - 0.5) * 0.1 && t < 0.48 + (R.vnoise(nx * 4, 3, seed + 99) - 0.5) * 0.12 && nx < 0.1 + (R.vnoise(t * 12, 4, seed + 99) - 0.5) * 0.5) return R.tone(rpa, tn);
        return c;
      }));
      else part('tap', [A[2], A[3], A[4], A[5], 2.2, 1.7], rs, skin(b));
      (v.zombie ? handR2 : hand)(A[4], A[5], A[6], b);
    }
    function drawTorso() {
      var top = shY - 3, bot = hipY + 3, ec = edgeC(rt);
      function hwAt(u) { return u < 0.35 ? 9.4 - u * 2 : u < 0.75 ? 8.7 - (u - 0.35) * 3 : 7.5 + (u - 0.75) * 2.4; }
      function shape(fx, fy, grow) {
        var u = (fy - top) / (bot - top), hw = hwAt(u) + grow;
        if (u < 0.16) { var k = (0.16 - u) / 0.16; hw -= 3.2 * k * k; }
        var hem = bot + 1.2 + R.vnoise(fx * 1.6, 0.5, seed + 13) * 2.4 + grow;
        var tc = Math.floor(fx * 0.42), tk = R.hash(tc, 7, seed), tw = fx * 0.42 - tc;
        if (v.zombie) { if (R.hash(Math.floor(fx * 2.3), 7, seed) < 0.25) hem -= 1.1; }
        else if (tk < 0.6) hem -= (1 - Math.abs(tw * 2 - 1)) * (2.0 + tk * 5.5);
        else if (tk > 0.85) hem += (1 - Math.abs(tw * 2 - 1)) * 1.6;
        if (v.coat) hem += 7;
        return fy >= top - grow && fy <= hem && Math.abs(fx - cxT) <= hw;
      }
      img.each(cxT - 12, top - 1, cxT + 12, bot + 12, function (fx, fy, xi, yi) {
        if (!shape(fx, fy, 0)) return shape(fx, fy, 0.35) ? ec : null;
        var u = (fy - top) / (bot - top), hw = hwAt(u) + 1.4, nx = (fx - cxT) / hw, ny = (u - 0.4) * 0.85;
        var fold = Math.sin(fx * 0.9 + fy * 0.55 + R.vnoise(fx * 0.4, fy * 0.4, seed + 3) * 4) * 0.18 + (u > 0.75 ? Math.sin(fx * 2.2) * 0.15 : 0);
        var tn = R.toneFor(nx, ny, R.fine(seed + 41) * 0.2 + fold), c = R.tone(rt, tn);
        if (rck && Math.floor(fx * 0.9 + fy * 0.12) % 3 === 0) c = R.lerpC(c, R.tone(rck, tn), 0.7);
        if (rck && Math.floor(fy * 0.9) % 3 === 0) c = R.lerpC(c, R.tone(rck, tn), 0.35);
        if (v.vest && Math.abs(fx - cxT - 0.5) > 2.6) c = R.tone(rv, tn + (Math.abs(fx - cxT - 0.5) < 3.1 ? -0.8 : 0));
        if (v.under && fx > cxT + 2 && fx < cxT + 5.2 && fy > top + 2.5) c = R.tone(rp(v.under), tn + 0.2);
        if (v.under && Math.abs(fx - cxT - 2) < 0.3 && fy > top + 2.5) c = R.tone(rt, 0.6);
        if (v.hood && fy < top + 2.6 && Math.abs(fx - cxT + 1) < 6) c = R.tone(rt, tn - 0.5 + (fy < top + 1 ? 0.9 : 0));
        if (v.hood && fy > top + 4 && fy < top + 15 && Math.abs(fx - cxT - 4) < 0.22) c = R.tone(rp(0xc8c0b0), 2.5);
        if (!v.zombie && fy > hipY - 0.6 && fy < hipY + 1.1) { c = R.tone(rp(0x3a2e22), tn); if (Math.abs(fx - cxT - 3) < 0.9) c = [170, 150, 90]; }
        c = dirt(c, 51);

        var rx = cxT - 3.5 + R.hash(1, 2, seed) * 4, ry = top + 9 + R.hash(3, 4, seed) * 8, ddx = (fx - rx) / 1.8, ddy = (fy - ry - (fx - rx) * 0.4) / 0.55;
        if (ddx * ddx + ddy * ddy < 1) c = v.zombie ? R.tone(rs, tn) : R.tone(rt, 0.15);
        if (v.zombie && fy > hipY - 6 && R.vnoise(fx * 1.5, fy * 0.6, seed + 77) > 0.62) c = R.tone(rs, tn);
        if (rpa && !v.zombie) {
          var pcx = cxT - 4 + R.hash(5, 6, seed) * 2, pcy = top + 15.5 + R.hash(6, 5, seed) * 3, pa = Math.atan2(fy - pcy, fx - pcx), pr = Math.sqrt((fx - pcx) * (fx - pcx) + (fy - pcy) * (fy - pcy));
          var prad = 2.6 + (R.vnoise(pa * 1.9 + 3, 0, seed + 91) - 0.5) * 1.8 + (R.hash(Math.floor((pa + 3.2) * 5), 2, seed) - 0.5) * 0.7;
          if (pr < prad) { c = R.tone(rpa, tn + (pr > prad - 0.5 ? -0.5 : 0)); if (pr > prad - 1.1 && pr < prad - 0.6 && (Math.floor(pa * 6 + seed) & 1)) c = [222, 212, 182]; }
        }

        var hcx2 = cxT - 5.2 + R.hash(8, 1, seed) * 1.5, hcy2 = top + 21 + R.hash(9, 2, seed) * 3, ha = Math.atan2(fy - hcy2, fx - hcx2), hr = Math.sqrt((fx - hcx2) * (fx - hcx2) * 0.7 + (fy - hcy2) * (fy - hcy2));
        var hrad = 1.9 + (R.vnoise(ha * 2.3, 1, seed + 93) - 0.5) * 1.3;
        if (!v.zombie && hr < hrad) c = R.tone(rs, tn - 0.9);
        else if (!v.zombie && hr < hrad + 0.7 && R.hash(Math.floor((ha + 3.2) * 9), 3, seed) < 0.55) c = R.tone(rt, tn + 0.9);
        return c;
      });

      for (var q = 0; q < 7 && !v.zombie; q++) {
        var tx = cxT - 8 + q * 2.6 + R.hash(q, 11, seed) * 1.4, ty = bot + 2.2 + R.vnoise(tx * 1.6, 0.5, seed + 13) * 2.0 + (v.coat ? 7 : 0), tl = 0.8 + R.hash(q, 12, seed) * 2.6;
        if (R.hash(q, 13, seed) < 0.3) continue;
        R.capsule(img, tx, ty - 0.6, tx + (R.hash(q, 14, seed) - 0.5) * 1.2, ty + tl, 0.24 + R.hash(q, 15, seed) * 0.22, function () { return R.tone(rt, 1.4); });
      }
    }
    function drawHead() {
      var hcx = hx + 1 + P.head * 8, hcy = 13 + bob + P.hunch + P.head * 3;
      part('cap', [hcx - 0.5, hcy + 5.5, hcx - 0.5, hcy + 8, 2.4], rs, skin(-0.9));
      var ecS = edgeC(rs), hs = v.hairStyle;
      R.ellipse(img, hcx, hcy, 6.4, 7.4, function () { return ecS; });
      R.ellipse(img, hcx, hcy, 6, 7, function (xi, yi, nx, ny) {
        var fx = R.SC.fx, fy = R.SC.fy, tn = R.toneFor(nx, ny, R.fine(seed + 61) * 0.1), c = R.tone(rs, tn);
        if (!v.zombie && nx > 0.1 && ny > 0.05 && ny < 0.45) c = R.lerpC(c, [200, 110, 90], 0.12);
        var strand = Math.sin(fx * 3.1 + Math.sin(fy * 1.3) * 2 + R.vnoise(fx, fy, 9) * 3) * 0.35, hair = R.tone(rh, tn + strand - (hs === 'messy' ? 0.6 : 0));
        var edgeN = R.vnoise(fx * 1.4, fy * 1.4, seed + 4) * 0.18;
        if (hs === 'short' && (ny < -0.35 + edgeN || (nx < -0.3 && ny < 0.3))) c = hair;
        if ((hs === 'long' || hs === 'ponytail') && (ny < -0.3 + edgeN || nx < -0.2)) c = hair;
        if (hs === 'messy' && (ny < -0.25 + R.vnoise(fx * 2, 0, 3) * 0.35 || nx < -0.4)) c = hair;
        if (hs === 'beanie' && ny < -0.12) { var knit = Math.sin(fx * 4.5) * 0.25; c = R.tone(rhat, tn + knit - (Math.abs(ny + 0.2) < 0.1 ? 0.8 : 0)); }
        if (hs === 'beanie' && ny >= -0.12 && nx < -0.4 && ny < 0.25) c = hair;
        if (hs === 'cap' && ny < -0.3) c = R.tone(rhat, tn);
        if (hs === 'cap' && ny >= -0.3 && nx < -0.45 && ny < 0.25) c = hair;
        if (hs === 'bandana' && ny < -0.2 && ny > -0.62) c = R.tone(rhat, tn + Math.sin(fx * 3) * 0.2);
        if (hs === 'bandana' && (ny <= -0.62 || (ny >= -0.2 && nx < -0.45 && ny < 0.2))) c = hair;
        if (v.beard && ny > 0.28 && nx > -0.45) c = R.tone(rh, tn + strand * 0.6);
        return c;
      });

      var ex = hcx + 3.3, ey = hcy - 0.6;
      R.ellipse(img, ex, ey, 0.95, 0.6, function () { return v.zombie ? [200, 196, 140] : [226, 220, 208]; });
      R.ellipse(img, ex + 0.25, ey, 0.5, 0.55, function () { return v.zombie ? [150, 150, 90] : [44, 32, 26]; });
      if (!v.zombie) R.ellipse(img, ex + 0.05, ey - 0.2, 0.18, 0.18, function () { return [250, 245, 235]; });
      R.taper(img, ex - 1, ey - 1.6, ex + 1.4, ey - 1.9, 0.42, 0.25, function () { return R.tone(rh, 0.7); });
      R.capsule(img, hcx + 5.4, hcy + 0.2, hcx + 6.2, hcy + 1.9, 0.6, function (xi, yi, nx, ny) { return R.tone(rs, R.toneFor(nx, ny, 0, -0.1)); });
      R.ellipse(img, hcx + 5, hcy + 2.4, 0.9, 0.35, function () { return R.tone(rs, 1); });
      R.taper(img, hcx + 2.6, hcy + 4.2, hcx + 4.4, hcy + 4.0, 0.3, 0.22, function () { return v.zombie ? [60, 52, 40] : R.tone(rs, 0.9); });
      if (hs !== 'long' && hs !== 'ponytail') R.ellipse(img, hcx - 1.8, hcy + 1.2, 0.95, 1.5, function (xi, yi, nx, ny) { return R.tone(rs, R.toneFor(nx, ny, 0, -0.4) - (nx * nx + ny * ny < 0.3 ? 0.7 : 0)); });
      if (hs === 'cap') R.taper(img, hcx + 4.5, hcy - 3.4, hcx + 9.6, hcy - 3.0, 0.75, 0.5, function (xi, yi, nx, ny) { return R.tone(rhat, ny < 0 ? 3 : 1.2); });
      if (hs === 'ponytail') part('tap', [hcx - 5.5, hcy - 2.5, hcx - 9, hcy + 7, 2.2, 1.2], rh, function (xi, yi, nx, ny) { return R.tone(rh, R.toneFor(nx, ny, Math.sin(R.SC.fy * 3) * 0.3, -0.4)); });
      if (hs === 'long') part('tap', [hcx - 4, hcy, hcx - 5, hcy + 10, 3.3, 2.4], rh, function (xi, yi, nx, ny) { return R.tone(rh, R.toneFor(nx, ny, Math.sin(R.SC.fx * 3.5) * 0.3, -0.3)); });
      if (hs === 'bandana') part('tap', [hcx - 6, hcy - 3, hcx - 10, hcy + 1.5, 1.2, 0.6], rhat, function (xi, yi, nx, ny) { return R.tone(rhat, R.toneFor(nx, ny, 0, -0.2)); });
    }
    function drawCrate() {
      var x0 = cxT + 5, y0 = shY + 6, w = 14, h = 12, wood = rp(0x9a7448), ec = edgeC(wood);
      img.rect(x0 - 0.35, y0 - 0.35, w + 0.7, h + 0.7, ec);
      img.rect(x0, y0, w, h, function (xi, yi, i, j, fx, fy) {
        var lx = fx - x0, ly = fy - y0, tn = ly < 2.6 ? 3.6 - ly * 0.2 : 2.2 + Math.sin(lx * 1.3 + R.vnoise(lx, ly * 0.2, 91) * 4) * 0.25;
        if (ly >= 2.6 && ((ly - 2.6) % 3.2) < 0.4) tn = 0.9;
        var lE = R.MIRROR.on ? w - lx : lx; if (lE < 0.6) tn += 0.6; if (lE > w - 0.6) tn -= 0.8;
        var c = R.tone(wood, tn + R.fine(92) * 0.15);
        if (Math.abs(lx - 7) < 0.9 && ly > 2.6) c = R.tone(rp(0x8a7a5a), tn - 0.3);
        return c;
      });
      [[3, 6], [10.5, 6], [3, 9.5], [10.5, 9.5]].forEach(function (p) { R.ellipse(img, x0 + p[0], y0 + p[1], 0.35, 0.35, function () { return [70, 66, 60]; }); });
    }
    function drawTool(A) {
      if (P.tool !== 'hammer') return;
      var fa = A[6], ux = Math.sin(fa), uy = Math.cos(fa), hx0 = A[4] + ux * 1.5, hy0 = A[5] + uy * 1.5, tx = hx0 + ux * 8, ty = hy0 + uy * 8, px = -uy, py = ux;
      part('cap', [hx0, hy0, tx, ty, 0.75], rp(0x8a6038), function (xi, yi, nx, ny) { return R.tone(rp(0x8a6038), R.toneFor(nx, ny, Math.sin(R.SC.fx * 4) * 0.15)); });
      part('cap', [tx - px * 2.6, ty - py * 2.6, tx + px * 3, ty + py * 3, 1.3], rp(0x8a8e94), function (xi, yi, nx, ny) { return R.tone(rp(0x8a8e94), R.toneFor(nx, ny, 0) + (ny < -0.4 ? 0.8 : 0)); });
    }

    var STEEL = 0x8c9198, GUNMETAL = 0x4e5258, GRIP = 0x2e2c2a, WOOD = 0x8e5e34, BATWOOD = 0xb88a52, TAPE = 0x2a2a2e, HGUN = 0x6a7078;
    function shaded(hex, bias) { return function (xi, yi, nx, ny) { return R.tone(rp(hex), R.toneFor(nx, ny, 0, bias || 0) + (ny < -0.45 ? 0.7 : 0)); }; }
    function rifleAlong(x0, y0, x1, y1) {
      function at(t) { return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; }
      var a = at(0), b = at(0.34), c = at(0.56), d = at(1), m = at(0.47), ux = (x1 - x0), uy = (y1 - y0), L = Math.sqrt(ux * ux + uy * uy), px = uy / L, py = -ux / L;
      part('tap', [a[0], a[1], b[0], b[1], 2.1, 1.3], rp(WOOD), shaded(WOOD));
      part('cap', [b[0], b[1], c[0], c[1], 1.35], rp(GUNMETAL), shaded(GUNMETAL));
      part('cap', [m[0], m[1], m[0] + px * 3.2, m[1] + py * 3.2, 0.75], rp(GRIP), shaded(GRIP));
      part('cap', [c[0], c[1], d[0], d[1], 0.7], rp(STEEL), shaded(STEEL));
      part('cap', [at(0.6)[0], at(0.6)[1], at(0.82)[0], at(0.82)[1], 1.05], rp(WOOD), shaded(WOOD, -0.2));
    }
    function drawRifleSlung() { rifleAlong(cxT - 6, hipY + 4, cxT + 6, shY - 11); R.capsule(img, cxT + 5, shY - 1, cxT - 2, hipY + 2, 0.45, function () { return R.tone(rp(0x5a4a36), 1.6); }); }
    function drawRifleHeld() { rifleAlong(cxT - 5, hipY + 1, cxT + 10, shY - 9); R.capsule(img, cxT + 5, shY - 1, cxT - 2, hipY + 2, 0.45, function () { return R.tone(rp(0x5a4a36), 1.6); }); }
    function heldDir(A) { var fa = A[6]; return [Math.sin(fa), Math.cos(fa)]; }
    function drawHandgun(A) {
      var u = heldDir(A), px = -u[1], py = u[0], hx0 = A[4] + u[0] * 1.6, hy0 = A[5] + u[1] * 1.6;
      part('cap', [hx0 - px * 0.4, hy0 - py * 0.4, hx0 + px * 3.2, hy0 + py * 3.2, 0.95], rp(GRIP), shaded(GRIP));
      part('cap', [hx0 + px * 3.0 - u[0] * 1.2, hy0 + py * 3.0 - u[1] * 1.2, hx0 + px * 3.0 + u[0] * 7.6, hy0 + py * 3.0 + u[1] * 7.6, 1.3], rp(HGUN), shaded(HGUN));
    }
    function drawHolster() { part('cap', [hx + 3.6, hipY - 1, hx + 4.4, hipY + 6, 1.5], rp(GRIP), shaded(GRIP)); part('cap', [hx + 3.4, hipY - 2.4, hx + 7.4, hipY - 2.8, 1.0], rp(HGUN), shaded(HGUN)); }
    function drawMelee(x0, y0, x1, y1, kind) {
      if (kind === 'bat') { part('tap', [x0, y0, x1, y1, 0.85, 1.75], rp(BATWOOD), shaded(BATWOOD)); part('cap', [x0, y0, x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.25, 0.95], rp(TAPE), shaded(TAPE)); }
      else { part('cap', [x0, y0, x1, y1, 0.85], rp(STEEL), function (xi, yi, nx, ny, t) { var c = shaded(STEEL)(xi, yi, nx, ny); return R.fbm(R.SC.fx * 0.8, R.SC.fy * 0.8, seed + 71) > 0.62 ? R.lerpC(c, [120, 70, 40], 0.45) : c; });
        part('cap', [x1 - (x1 - x0) * 0.08, y1 - (y1 - y0) * 0.08, x1, y1, 1.15], rp(GUNMETAL), shaded(GUNMETAL)); }
    }
    function drawHeld(A) {
      var u = heldDir(A), hx0 = A[4] + u[0] * 1.2, hy0 = A[5] + u[1] * 1.2;
      if (WPN === 'handgun') drawHandgun(A);
      else if (WPN === 'pipe' || WPN === 'bat') drawMelee(hx0 - u[0] * 3, hy0 - u[1] * 3, hx0 + u[0] * 15, hy0 + u[1] * 15, WPN);
    }
    var LB = legAt(P.thighB, P.kneeB), LF = legAt(P.thighF, P.kneeF), AB = armAt(P.armB), AF = armAt(P.armF);
    var busy = !!P.tool || !!P.carry;

    function layered(fn) { var base = img; img = new R.Img(FW, FH, R.SS); fn(); var L = img; img = base; R.castShadow(img, L, 0, 0, 0.7, 0.6, 170); img.blit(L, 0, 0); }
    drawArm(AB, true); drawLeg(LB, true); drawTorso();
    if (WPN === 'rifle' && busy) layered(drawRifleSlung);
    if ((WPN === 'pipe' || WPN === 'bat') && busy) layered(function () { drawMelee(cxT + 4, hipY + 8, cxT - 6, shY - 4, WPN); });
    layered(function () { drawLeg(LF, false); });
    layered(drawHead);
    if (P.carry) layered(drawCrate);
    if (WPN === 'rifle' && !busy) layered(drawRifleHeld);
    if (WPN === 'handgun' && busy) layered(drawHolster);
    layered(function () { drawArm(AF, false); drawTool(AF); if (!busy) drawHeld(AF); });
    return img;
  }

  var WEAPONS = ['rifle', 'handgun', 'pipe', 'bat'];
  function weaponKind(w) { return w === true ? 'rifle' : WEAPONS.indexOf(w) >= 0 ? w : null; }
  var cache = {}, timing = { frames: 0, ms: 0 };
  function now() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  function frame(variant, anim, i, facing, armed) {
    var k = variant + '|' + anim + '|' + i + '|' + facing + '|' + (weaponKind(armed) || 0);
    if (cache[k]) return cache[k];
    var zi = typeof variant === 'string' && variant.charAt(0) === 'Z' ? (+variant.slice(1) || 0) % ZOMBIES.length : -1;
    var t0 = now(), v = zi >= 0 ? ZOMBIES[zi] : VARIANTS[variant % VARIANTS.length];
    v.seed = zi >= 0 ? 501 + zi * 37 : 11 + 17 * (variant % VARIANTS.length);
    R.MIRROR.on = facing < 0;
    var P = pose(anim, i % ANIMS[anim].frames); if (zi > 0) P = zPose(P, anim, zi);
    var art; try { art = drawFigure(v, P, { weapon: weaponKind(armed) }); } finally { R.MIRROR.on = false; }
    var img = R.bake(art); if (facing < 0) img = R.flipX(img);
    timing.frames++; timing.ms += now() - t0;
    cache[k] = img; return img;
  }
  function frameIndex(anim, ms, distPx) { var a = ANIMS[anim]; if (a.pxPerFrame) return Math.floor(Math.abs(distPx || 0) / a.pxPerFrame) % a.frames; return Math.floor(ms / a.msPerFrame) % a.frames; }
  function sheet(variant, anims, armed) {
    anims = anims || ['idle', 'walk', 'work', 'carry'];
    var maxN = 0; anims.forEach(function (a) { maxN = Math.max(maxN, ANIMS[a].frames); });
    var W = FW * R.ART, H = FH * R.ART, out = new R.Img(W * maxN, H * anims.length, 1);
    anims.forEach(function (a, row) { for (var i = 0; i < ANIMS[a].frames; i++) out.blit(frame(variant, a, i, 1, armed), i * W, row * H); });
    return out;
  }
  return { FRAME_W: FW * R.ART, FRAME_H: FH * R.ART, FOOT_Y: FOOT_Y * R.ART, CENTER_X: CX * R.ART,
    VARIANTS: VARIANTS, WEAPONS: WEAPONS, weaponKind: weaponKind, ZOMBIE: ZOMBIE, ZOMBIES: ZOMBIES, ZPOSE: ZPOSE, ANIMS: ANIMS, frame: frame, frameIndex: frameIndex, sheet: sheet, pose: pose, _cache: cache, timing: timing };
});

