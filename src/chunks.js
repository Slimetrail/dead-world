/* Dead World - M1-B r2 base test, box only, not the stack pick, grey placeholders. Throwaway.
 * Draw-only-what-you-see (his t4347u / t4348u): which chunks are on screen (+ margin), and a cache
 * that loads a chunk's placeholder picture when it comes into view and drops it when it leaves.
 * r2 (EVE-CHECK-M1B P5 / CHUNK-1): a chunk can span several floors, and the margin is set separately
 * across (X) and up/down (Y). All geometry is in DEVICE pixels (stickers are drawn 1:1, P6).
 * Geometry is Eve's starting proposal: cell 128, floor pitch 288 - TO CONFIRM (GTL + Phone Tech Support).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DWChunks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // TO CONFIRM: cell 128 px, floor pitch 288 px (EVE-CHECK-M1B section 8 starting proposal). Sky band 96 px = Game Builder placeholder.
  var GEOM = { cellPx: 128, floorPx: 288, skyPx: 96 };

  // opts: { chunkW (cells), chunkFloors (floors per chunk row), marginX (chunks), marginY (chunk rows) }
  // camera = {x, y} world device px (top-left of view); view = {w, h} device px.
  // Keys are "row:col"; row r covers floors r*chunkFloors .. r*chunkFloors+chunkFloors-1.
  function visibleChunks(camera, view, opts, geom) {
    geom = geom || GEOM;
    var cw = opts.chunkW * geom.cellPx, ch = (opts.chunkFloors || 1) * geom.floorPx;
    var mx = opts.marginX == null ? 1 : opts.marginX, my = opts.marginY == null ? 1 : opts.marginY;
    var y0 = camera.y - geom.skyPx, y1 = camera.y + view.h - geom.skyPx;
    var r1 = Math.floor((y1 - 1) / ch);
    var r0 = Math.max(0, Math.floor(y0 / ch));
    var c0 = Math.floor(camera.x / cw), c1 = Math.floor((camera.x + view.w - 1) / cw);
    var on = [], all = [];
    if (r1 < 0) return { onScreen: on, wanted: all }; // only sky on screen
    for (var r = r0 - my; r <= r1 + my; r++) {
      if (r < 0) continue;
      for (var c = c0 - mx; c <= c1 + mx; c++) {
        var k = r + ':' + c;
        all.push(k);
        if (r >= r0 && r <= r1 && c >= c0 && c <= c1) on.push(k);
      }
    }
    return { onScreen: on, wanted: all };
  }
  function chunkKeyFor(f, x, opts) { return Math.floor(f / (opts.chunkFloors || 1)) + ':' + Math.floor(x / opts.chunkW); }
  function chunkPx(opts, geom) { geom = geom || GEOM; return { w: opts.chunkW * geom.cellPx, h: (opts.chunkFloors || 1) * geom.floorPx }; }

  // Worst case over every camera offset inside one chunk (stepPx grid), plus the y offset of the sky band.
  function measure(view, opts, geom, stepPx) {
    geom = geom || GEOM; stepPx = stepPx || 8;
    var p = chunkPx(opts, geom), maxLoaded = 0, maxOn = 0, sumLoaded = 0, n = 0;
    for (var ox = 0; ox < p.w; ox += stepPx) for (var oy = 0; oy < p.h; oy += stepPx) {
      // camera deep in the base (well below the sky) so the vertical margin applies both ways
      var cam = { x: 10 * p.w + ox, y: geom.skyPx + 10 * p.h + oy };
      var v = visibleChunks(cam, view, opts, geom);
      if (v.wanted.length > maxLoaded) maxLoaded = v.wanted.length;
      if (v.onScreen.length > maxOn) maxOn = v.onScreen.length;
      sumLoaded += v.wanted.length; n++;
    }
    var bytes = p.w * p.h * 4;
    return { chunkPx: p.w + 'x' + p.h, maxLoaded: maxLoaded, maxOnScreen: maxOn, meanLoaded: +(sumLoaded / n).toFixed(2),
      bytesPerChunk: bytes, maxTextureMB: +(maxLoaded * bytes / 1048576).toFixed(1), meanTextureMB: +(sumLoaded / n * bytes / 1048576).toFixed(1),
      viewTextureMB: +(view.w * view.h * 4 / 1048576).toFixed(1) };
  }

  function ChunkCache(factory) {
    this.factory = factory; // (row, chunkCol) -> picture object; may have .release()
    this.loaded = new Map();
    this.loads = 0; this.unloads = 0;
  }
  ChunkCache.prototype.sync = function (wantedKeys) {
    var want = new Set(wantedKeys), self = this;
    Array.from(this.loaded.keys()).forEach(function (k) {
      if (!want.has(k)) { var pic = self.loaded.get(k); if (pic && pic.release) pic.release(); self.loaded.delete(k); self.unloads++; }
    });
    wantedKeys.forEach(function (k) {
      if (!self.loaded.has(k)) { var p = k.split(':'); self.loaded.set(k, self.factory(+p[0], +p[1])); self.loads++; }
    });
  };
  ChunkCache.prototype.invalidate = function (k) { var pic = this.loaded.get(k); if (pic && pic.release) pic.release(); this.loaded.delete(k); };
  ChunkCache.prototype.clear = function () { var self = this; Array.from(this.loaded.keys()).forEach(function (k) { self.invalidate(k); }); };
  ChunkCache.prototype.textureBytes = function () { var b = 0; this.loaded.forEach(function (p) { if (p && p.bytes) b += p.bytes; }); return b; };

  return { GEOM: GEOM, visibleChunks: visibleChunks, chunkKeyFor: chunkKeyFor, chunkPx: chunkPx, measure: measure, ChunkCache: ChunkCache };
});
