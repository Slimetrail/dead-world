(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWCamera = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function stops() { return D.v('camera.zoomStops').slice(); }
  function defaultIndex() { return stops().indexOf(D.v('camera.defaultZoom')); }

  function fitScale(worldW, worldH, viewW, viewH) { return Math.min(viewW / Math.max(1, worldW), viewH / Math.max(1, worldH)); }
  function Camera(opts) {
    opts = opts || {}; this.x = 0; this.y = 0; this.zi = defaultIndex(); this.fitS = opts.fitScale || 1; this.fly = null;
    if (this.zi < 0) throw new Error('camera.defaultZoom is not one of camera.zoomStops');
  }
  Camera.prototype.mode = function () { return D.v('camera.mode'); };
  Camera.prototype.setMode = function (m) { if (m !== D.v('camera.mode')) throw new Error('camera mode ' + m + ': phase 1 has only the side cross-section (camera.topTiltDeg is UNUSED-PHASE)'); return m; };
  Camera.prototype.setFit = function (worldW, worldH, viewW, viewH) { this.fitS = fitScale(worldW, worldH, viewW, viewH); return this.fitS; };
  Camera.prototype.scaleAt = function (i) { var s = stops()[i]; return s === 'fit' ? this.fitS : s; };
  Camera.prototype.scale = function () { return this.scaleAt(this.zi); };
  Camera.prototype.stopCount = function () { return stops().length; };
  Camera.prototype.setZoom = function (i, sx, sy) {
    i = Math.max(0, Math.min(stops().length - 1, i)); if (i === this.zi) return false;
    var z0 = this.scale(), wx = (sx || 0) / z0 + this.x, wy = (sy || 0) / z0 + this.y; this.zi = i; var z1 = this.scale();
    this.x = Math.round(wx - (sx || 0) / z1); this.y = Math.max(0, Math.round(wy - (sy || 0) / z1)); return true;
  };
  Camera.prototype.pan = function (dx, dy) { var z = this.scale(); this.x = Math.round(this.x - dx / z); this.y = Math.max(0, Math.round(this.y - dy / z)); };

  Camera.prototype.posFor = function (c, zi, viewW, viewH) { var z = this.scaleAt(zi); return { x: Math.round(c.x - viewW / z / 2), y: Math.max(0, Math.round(c.y - viewH / z * D.v('camera.roomViewFrac'))) }; };
  Camera.prototype.center = function (viewW, viewH) { var z = this.scale(); return { x: this.x + viewW / z / 2, y: this.y + viewH / z * D.v('camera.roomViewFrac') }; };

  Camera.prototype.flyTo = function (toC, toZi, viewW, viewH, done) { this.fly = { t0: null, from: this.center(viewW, viewH), to: toC, z0: this.zi, z1: toZi, w: viewW, h: viewH, done: done || null }; };
  Camera.prototype.step = function (t) {
    var f = this.fly; if (!f) return null; if (f.t0 == null) f.t0 = t;
    var p = Math.min(1, (t - f.t0) / D.v('camera.flyMs')), e = ease(p);
    this.zi = Math.round(f.z0 + (f.z1 - f.z0) * e);
    var k = this.posFor({ x: f.from.x + (f.to.x - f.from.x) * e, y: f.from.y + (f.to.y - f.from.y) * e }, this.zi, f.w, f.h); this.x = k.x; this.y = k.y;
    if (p >= 1) { this.fly = null; if (f.done) f.done(); return 'done'; } return 'flying';
  };
  Camera.prototype.finishFly = function () { var guard = 0; while (this.fly && guard++ < 1e6) this.step((this.fly.t0 || 0) + D.v('camera.flyMs') + 1); };

  function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  function topView() { var e = D.peek('camera.topTiltDeg'); return { tiltDeg: e.v, status: e.status, used: false }; }
  return { Camera: Camera, stops: stops, defaultIndex: defaultIndex, fitScale: fitScale, ease: ease, topView: topView };
});

