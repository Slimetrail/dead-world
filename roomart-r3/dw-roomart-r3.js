/* Dead World room art r3: the command center as baked Blender/Cycles art (room-look-test-r3).
 * 3 parallax layers (back wall / room / front earth+slab) + an additive haze-light layer that moves with the room layer, 24-frame animated regions (screens, LEDs, globe = 'fx';
 * the three operators = 'crew') at 12 fps, and two character sprite loops (maintenance worker mopping, zombie walk).
 * Every image was rendered natively at each zoom's own pixel size; it is only ever drawn 1:1 at whole device pixels
 * (no scaling, no smoothing, no filters). Only the current zoom's images are kept in memory.
 * API (nothing is drawn until a zoom's bundle has loaded; the old drawRoom picture shows until then):
 *   DWRoomArtR3.covers(room)                                  -> true for a 2-cell 'command center'
 *   DWRoomArtR3.draw(ctx, base, zi, toScreen, view, tMs)      per frame, after the chunk pictures, before people
 *   DWRoomArtR3.drawSprite(ctx, zi, who, tMs, footX, footY, frameOverride)   who = 'maint' | 'zombie'
 *   DWRoomArtR3.bytes(zi), DWRoomArtR3.ready(zi), DWRoomArtR3.parallax = { back: .06, mid: .03, front: 0 }, DWRoomArtR3.base (folder)
 */
(function () {
  'use strict';
  var A = window.DWRoomArtR3Atlas, ZN = ['overview', 'normal', 'close'], CW = 128, FH = 288, SKY = null;
  var st = { zi: -1, imgs: {}, ok: false, loading: {} };
  var me = { parallax: { back: 0.06, mid: 0.03, front: 0 }, base: 'roomart-r3/' };
  function geom() { if (SKY == null) { var G = window.DWChunks && window.DWChunks.GEOM; if (G) { CW = G.cellPx; FH = G.floorPx; SKY = G.skyPx; } else SKY = 0; } }
  function want(zi) {
    if (st.zi === zi) return st.ok;
    var z = ZN[zi], data = window.DWRoomArtR3Data && window.DWRoomArtR3Data[z];
    if (!data) {
      if (!st.loading[z]) { st.loading[z] = 1; var s = document.createElement('script'); s.src = me.base + 'roomart-r3-' + z + '.js'; document.head.appendChild(s); }
      return false;
    }
    st.zi = zi; st.ok = false; st.imgs = {};                       // only this zoom's images stay referenced (memory)
    var n = 0, keys = Object.keys(data);
    keys.forEach(function (k) { var im = new Image(); im.onload = function () { if (++n === keys.length && st.zi === zi) st.ok = true; }; im.src = data[k]; st.imgs[k] = im; });
    return false;
  }
  function frame(tMs, n) { return Math.floor(tMs / (1000 / A.fps)) % n; }
  me.covers = function (r) { return !!r && r.type === A.room_type && r.w === A.room_cells; };
  me.ready = function (zi) { return st.zi === zi && st.ok; };
  me.bytes = function (zi) { return st.zi === zi && st.ok ? A.zooms[ZN[zi]].bytes_decoded : 0; };
  me.draw = function (ctx, base, zi, toScreen, view, tMs) {
    geom(); if (!want(zi)) return 0;
    var Z = A.zooms[ZN[zi]], gw = Z.room_px[0], gh = Z.room_px[1], mg = Z.margin_px, drawn = 0, I = st.imgs, P = me.parallax;
    base.rooms.forEach(function (r) {
      if (!me.covers(r)) return;
      var xy = toScreen(r.x * CW, SKY + r.f * FH), sx = xy[0], sy = xy[1];
      if (sx > view.w || sy > view.h || sx + gw < 0 || sy + gh < 0) return;
      var d = sx + gw / 2 - view.w / 2;
      function off(k) { return Math.max(-mg, Math.min(mg, -Math.round(k * d))); }
      var ob = off(P.back), om = off(P.mid), of = off(P.front), fi = frame(tMs, 24); me.last = { back: ob, mid: om, front: of, frame: fi };
      var top = r.f === 0 ? Math.round(40 * Z.scale) : 0;   // a surface room keeps look.js's roof slab (top 40 world units)
      ctx.save(); ctx.beginPath(); ctx.rect(sx, sy + top, gw, gh - top); ctx.clip(); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(I[Z.layers.back.file], sx - mg + ob, sy);
      ctx.drawImage(I[Z.layers.mid.file], sx - mg + om, sy);
      Z.anim.forEach(function (a) { ctx.drawImage(I[a.file], (fi % a.cols) * a.w, Math.floor(fi / a.cols) * a.h, a.w, a.h, sx - mg + om + a.x, sy + a.y, a.w, a.h); });
      if (Z.layers.haze) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(I[Z.layers.haze.file], sx - mg + om, sy); ctx.globalCompositeOperation = 'source-over'; } // haze light: additive (Cycles volume passes)
      ctx.drawImage(I[Z.layers.front.file], sx - mg + of, sy);
      ctx.restore(); drawn++;
    });
    return drawn;
  };
  me.roomPx = function (zi, X, Y, Zw) { var M = A.zooms[ZN[zi]].world_to_px; return [M[0][0] * X + M[0][1] * Y + M[0][2] * Zw + M[0][3], M[1][0] * X + M[1][1] * Y + M[1][2] * Zw + M[1][3]]; };
  me.drawSprite = function (ctx, zi, who, tMs, fx, fy, fr) {
    if (!want(zi)) return false;
    var S = A.zooms[ZN[zi]].sprites[who], i = fr == null ? frame(tMs, S.frames) : fr % S.frames;
    ctx.drawImage(st.imgs[S.file], i * S.cell, 0, S.cell, S.cell, Math.round(fx - S.foot[0]), Math.round(fy - S.foot[1]), S.cell, S.cell); return true;
  };
  window.DWRoomArtR3 = me;
})();
