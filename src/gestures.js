(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DWGestures = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var RULES = { tapSlopPx: 16, tapMaxMs: 499, longPressMs: 500,
    pinchInRatio: 0.8, pinchOutRatio: 1.25 };
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  function Recognizer(h) {
    this.h = h || {}; this.pts = {}; this.n = 0; this.st = 'idle'; this.timer = null; this.first = null; this.d0 = 0; this.last = null;
    this.counts = { tap: 0, longPress: 0, panStart: 0, pinch: 0 };
  }
  Recognizer.prototype._set = function (fn, ms) { var h = this.h; return h.setTimer ? h.setTimer(fn, ms) : setTimeout(fn, ms); };
  Recognizer.prototype._clear = function () { if (this.timer == null) return; var h = this.h; if (h.clearTimer) h.clearTimer(this.timer); else clearTimeout(this.timer); this.timer = null; };
  Recognizer.prototype._emit = function (name) { var f = this.h[name]; if (f) f.apply(null, Array.prototype.slice.call(arguments, 1)); };
  Recognizer.prototype.down = function (e) {
    this.pts[e.id] = { x: e.x, y: e.y, x0: e.x, y0: e.y, t0: e.t, max: 0 }; this.n++;
    var self = this;
    if (this.n === 1) {
      this.st = 'press'; this.first = e.id; this.last = { x: e.x, y: e.y };
      this._clear();
      this.timer = this._set(function () { self.timer = null; var p = self.pts[self.first]; if (self.st === 'press' && p && p.max <= RULES.tapSlopPx) { self.st = 'held'; self.counts.longPress++; self._emit('onLongPress', p.x0, p.y0); } }, RULES.longPressMs);
    } else if (this.n === 2) {
      this._clear();
      if (this.st === 'pan') this._emit('onPanEnd');
      this.st = 'pinch'; this.counts.pinch++;
      var ids = Object.keys(this.pts); this.d0 = Math.max(1, dist(this.pts[ids[0]], this.pts[ids[1]]));
      this._emit('onPinchStart');
    }
  };
  Recognizer.prototype.move = function (e) {
    var p = this.pts[e.id]; if (!p) return;
    p.x = e.x; p.y = e.y; p.max = Math.max(p.max, dist(p, { x: p.x0, y: p.y0 }));
    if ((this.st === 'press' || this.st === 'held') && e.id === this.first && p.max > RULES.tapSlopPx) {
      this._clear(); this.st = 'pan'; this.counts.panStart++; this._emit('onPanStart');
      this._emit('onPan', p.x - p.x0, p.y - p.y0); this.last = { x: p.x, y: p.y };
    } else if (this.st === 'pan' && e.id === this.first) {
      this._emit('onPan', p.x - this.last.x, p.y - this.last.y); this.last = { x: p.x, y: p.y };
    }
  };
  Recognizer.prototype._pinchEnd = function () {
    var ids = Object.keys(this.pts); if (ids.length < 2) return;
    var a = this.pts[ids[0]], b = this.pts[ids[1]];
    this._emit('onPinchEnd', dist(a, b) / this.d0, (a.x + b.x) / 2, (a.y + b.y) / 2);
  };
  Recognizer.prototype.up = function (e, cancelled) {
    var p = this.pts[e.id]; if (!p) return;
    if (this.st === 'pinch' && this.n === 2) { this._pinchEnd(); this.st = 'dead'; }
    else if (this.st === 'press' && e.id === this.first) {
      this._clear();
      if (!cancelled && p.max <= RULES.tapSlopPx && e.t - p.t0 <= RULES.tapMaxMs) { this.counts.tap++; this._emit('onTap', p.x0, p.y0); }
      this.st = 'idle';
    } else if (this.st === 'pan' && e.id === this.first) { this._emit('onPanEnd'); this.st = 'idle'; }
    else if (this.st === 'held' && e.id === this.first) this.st = 'idle';
    delete this.pts[e.id]; this.n--;
    if (this.n <= 0) { this.n = 0; this.pts = {}; this.st = 'idle'; this._clear(); }
  };
  Recognizer.prototype.cancel = function (e) { this.up(e, true); };

  function pinchStep(ratio) { return ratio >= RULES.pinchOutRatio ? 1 : ratio <= RULES.pinchInRatio ? -1 : 0; }

  function Confirmer() { this.sel = null; }
  Confirmer.prototype.reset = function () { this.sel = null; };

  Confirmer.prototype.tapCell = function (mode, f, x) {
    if (!mode) { this.sel = null; return { kind: 'none' }; }
    if (this.sel && this.sel.mode === mode && this.sel.f === f && this.sel.x === x) { this.sel = null; return { kind: 'confirm', mode: mode, f: f, x: x }; }
    this.sel = { mode: mode, f: f, x: x }; return { kind: 'highlight', mode: mode, f: f, x: x };
  };
  return { RULES: RULES, Recognizer: Recognizer, Confirmer: Confirmer, pinchStep: pinchStep };
});

