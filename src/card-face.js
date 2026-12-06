(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DWCardFace = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var GW = 24, GH = 30;
  function hex(n) { return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6); }
  function shade(n, k) { var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; function c(x) { return Math.max(0, Math.min(255, Math.round(x * k))); } return (c(r) << 16) | (c(g) << 8) | c(b); }
  var FALLBACK = [{ skin: 0xc68c62, hair: 0x3a2a1e, hairStyle: 'beanie', hat: 0x7a3b2e, top: 0x5f6b4a }, { skin: 0xe0b08c, hair: 0x8a5a2b, hairStyle: 'ponytail', top: 0x7b4a36 }, { skin: 0x8d5a3b, hair: 0x1e1a18, hairStyle: 'cap', hat: 0x9a7b3e, top: 0x8f8a78, beard: true },
    { skin: 0xf0c8a4, hair: 0xb89a5a, hairStyle: 'short', top: 0x8a4a4a }, { skin: 0x6b4630, hair: 0x141210, hairStyle: 'bandana', hat: 0x9a3a3a, top: 0x4a4e58 }, { skin: 0xd49a70, hair: 0x5a2e1a, hairStyle: 'long', top: 0x3f5a72 }];
  function variants() { var S = typeof window !== 'undefined' && window.DWSprites; return S && S.VARIANTS && S.VARIANTS.length ? S.VARIANTS : FALLBACK; }

  function cells(variant, pid) {
    var V = variants(), v = V[((variant % V.length) + V.length) % V.length], out = [], h = pid * 2654435761 >>> 0;
    function put(x, y, c) { if (x >= 0 && x < GW && y >= 0 && y < GH) out.push({ x: x, y: y, c: c }); }
    function rect(x, y, w, hh, c) { for (var j = 0; j < hh; j++) for (var i = 0; i < w; i++) put(x + i, y + j, c); }
    var skin = v.skin, sk2 = shade(skin, 0.82), sk3 = shade(skin, 0.66), hair = v.hair, hair2 = shade(hair, 0.7), top = v.top, hat = v.hat != null ? v.hat : v.hair;
    rect(0, 0, GW, GH, 0x9fb4c4); rect(0, 0, GW, 3, 0x93a9bb);
    for (var y = 24; y < GH; y++) { var inset = Math.max(0, 25 - y - 1 + 2); rect(inset, y, GW - 2 * inset, 1, top); put(inset + 1, y, shade(top, 1.15)); put(GW - inset - 2, y, shade(top, 0.8)); }
    rect(9, 21, 6, 4, sk2);
    for (y = 3; y <= 22; y++) for (var x = 4; x < 20; x++) {
      var dx = (x - 11.5) / 7.6, dy = (y - 12.5) / 9.6; if (dx * dx + dy * dy <= 1) put(x, y, x >= 15 ? sk2 : skin);
    }
    put(3, 12, skin); put(3, 13, sk2); put(20, 12, sk2); put(20, 13, sk3);
    var hs = v.hairStyle;
    if (hs === 'short') { rect(5, 3, 14, 3, hair); rect(4, 5, 2, 5, hair); rect(18, 5, 2, 5, hair); rect(7, 6, 10, 1, hair2); }
    else if (hs === 'long' || hs === 'ponytail') { rect(5, 3, 14, 3, hair); rect(3, 5, 3, hs === 'long' ? 17 : 9, hair); rect(18, 5, 3, hs === 'long' ? 17 : 9, hair); if (hs === 'ponytail') rect(20, 9, 3, 12, hair2); rect(7, 6, 10, 1, hair2); }
    else if (hs === 'beanie') { rect(4, 2, 16, 7, hat); rect(4, 8, 16, 1, shade(hat, 0.75)); rect(6, 3, 12, 1, shade(hat, 1.2)); }
    else if (hs === 'cap') { rect(5, 2, 14, 5, hat); rect(3, 7, 18, 2, shade(hat, 0.75)); rect(6, 3, 12, 1, shade(hat, 1.2)); }
    else if (hs === 'bandana') { rect(5, 3, 14, 2, hair); rect(4, 5, 16, 3, hat); rect(18, 8, 3, 2, hat); }
    else { rect(5, 3, 14, 3, hair); }
    var eye = (h & 1) ? 0x2c3a52 : 0x3a2a1e;
    rect(8, 13, 3, 2, 0xf4f0e8); rect(14, 13, 3, 2, 0xf4f0e8); rect(9, 13, 2, 2, eye); rect(15, 13, 2, 2, eye);
    rect(8, 11, 4, 1, hair2); rect(14, 11, 4, 1, hair2);
    rect(12, 14, 1, 4, sk3); rect(11, 18, 3, 1, sk3);
    rect(9, 20, 6, 1, shade(skin, 0.55));
    if (v.beard) { rect(6, 17, 3, 5, hair); rect(15, 17, 3, 5, hair); rect(7, 21, 10, 2, hair); rect(9, 19, 6, 1, hair2); rect(9, 20, 6, 1, shade(skin, 0.55)); }
    if (h & 2) { put(15, 8, sk3); put(14, 9, sk3); put(13, 10, sk3); }
    if (h & 4) { rect(7, 16, 2, 1, sk3); }
    return out;
  }

  function draw(canvas, variant, pid, px) {
    px = Math.max(1, Math.floor(px || 1)); canvas.width = GW * px; canvas.height = GH * px; var ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    cells(variant, pid).forEach(function (c) { ctx.fillStyle = hex(c.c); ctx.fillRect(c.x * px, c.y * px, px, px); });
    return canvas;
  }
  return { GW: GW, GH: GH, cells: cells, draw: draw, variants: variants };
});

