(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWGrid = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function key(f, x) { return f + ',' + x; }
  function widthFor(type) { var w = D.v('grid.roomWidths'); return w[type] != null ? w[type] : w.other; }

  function Grid(opts) {
    opts = opts || {}; this.cells = {}; this.rooms = []; this.jobs = []; this.nextJob = 1; this.now = 0; this.events = []; this.stairsX = 0; this.entrance = null;
    if (opts.empty) return;
    var x = 0, self = this;
    (opts.rooms || []).forEach(function (r) { var w = widthFor(r.type); self._roomNow(r.id, r.type, 0, x, w); x += w; });
    var sx = x, below = D.v('grid.startFloorsBelow'), half = D.v('grid.startDugHalfWidth');
    for (var f = 0; f <= below; f++) this.cells[key(f, sx)] = { t: 'stairs' };
    for (f = 1; f <= below; f++) for (var cx = sx - half; cx <= sx + half; cx++) if (cx !== sx) this.cells[key(f, cx)] = { t: 'open' };
    this.stairsX = sx;
    var ew = widthFor('entrance'); this.entrance = this._roomNow(null, 'entrance', 0, -ew, ew);
  }
  Grid.prototype._roomNow = function (id, type, f, x, w) {
    var r = { id: id, type: type, f: f, x: x, w: w }; for (var i = 0; i < w; i++) this.cells[key(f, x + i)] = { t: 'room', room: id === null ? 'entrance' : id };
    this.rooms.push(r); return r;
  };
  Grid.prototype.cell = function (f, x) { var c = this.cells[key(f, x)]; if (c) return c; return f === 0 ? { t: 'open', def: true } : { t: 'rock', def: true }; };
  Grid.prototype.walkable = function (f, x) { var t = this.cell(f, x).t; return t === 'open' || t === 'room' || t === 'stairs'; };
  Grid.prototype.bounds = function () {
    var minX = 0, maxX = 0, maxF = 0, self = this;
    Object.keys(this.cells).forEach(function (k) { var p = k.split(','), f = +p[0], x = +p[1], c = self.cells[k]; if (x < minX) minX = x; if (x > maxX) maxX = x; if (c.t !== 'rock' && f > maxF) maxF = f; });
    var m = D.v('grid.surfaceMarginCells'); return { minX: minX - m, maxX: maxX + m, maxF: maxF, baseMinX: minX, baseMaxX: maxX };
  };
  Grid.prototype.lowestLevel = function () { return this.bounds().maxF; };
  Grid.prototype.roomAt = function (f, x) { var c = this.cell(f, x); if (c.t !== 'room') return null; for (var i = 0; i < this.rooms.length; i++) { var r = this.rooms[i]; if (r.f === f && x >= r.x && x < r.x + r.w) return r; } return null; };
  Grid.prototype.roomById = function (id) { for (var i = 0; i < this.rooms.length; i++) if (this.rooms[i].id === id) return this.rooms[i]; return null; };
  Grid.prototype._busy = function (f, x) { return this.jobs.some(function (j) { return j.f === f && x >= j.x && x < j.x + j.w; }); };

  Grid.prototype.canDig = function (f, x) {
    if (f < 1 || this.cell(f, x).t !== 'rock') return false;
    if (this._busy(f, x)) return false;
    if (this.walkable(f, x - 1) || this.walkable(f, x + 1)) return true;
    return this.cell(f - 1, x).t === 'stairs';
  };
  Grid.prototype.dig = function (f, x) {
    if (!this.canDig(f, x)) return null;
    var j = { id: this.nextJob++, kind: 'dig', f: f, x: x, w: 1, start: this.now, need: D.v('grid.digGameMinutes') };
    this.cells[key(f, x)] = { t: 'rock', digging: j.id }; this.jobs.push(j); this.events.push({ type: 'dig-start', f: f, x: x, at: this.now }); return j;
  };
  Grid.prototype.canPlaceRoom = function (f, x, w) {
    for (var i = 0; i < w; i++) { if (this.cell(f, x + i).t !== 'open') return false; if (this._busy(f, x + i)) return false; }
    return true;
  };

  Grid.prototype.reserveRoom = function (type, f, x, build) {
    var w = widthFor(type); if (!this.canPlaceRoom(f, x, w)) return null;
    var j = { id: this.nextJob++, kind: 'room', type: type, f: f, x: x, w: w, start: this.now, need: null, build: build == null ? null : build };
    this.jobs.push(j); this.events.push({ type: 'build-start', roomType: type, f: f, x: x, w: w, at: this.now }); return j;
  };

  Grid.prototype.finishRoom = function (jobId, worldRoomId) {
    var j = null; this.jobs.forEach(function (o) { if (o.id === jobId && o.kind === 'room') j = o; }); if (!j) return null;
    this.jobs.splice(this.jobs.indexOf(j), 1); var r = this._roomNow(worldRoomId, j.type, j.f, j.x, j.w); this.events.push({ type: 'build-done', room: worldRoomId, roomType: j.type, at: this.now }); return r;
  };

  Grid.prototype.removeRoom = function (worldRoomId) {
    var r = this.roomById(worldRoomId); if (!r) return false; for (var i = 0; i < r.w; i++) this.cells[key(r.f, r.x + i)] = { t: 'open' };
    this.rooms.splice(this.rooms.indexOf(r), 1); this.events.push({ type: 'room-removed', room: worldRoomId, at: this.now }); return true;
  };
  Grid.prototype.placeStairs = function (f, x) {
    if (this.cell(f, x).t !== 'open') return null;
    var j = { id: this.nextJob++, kind: 'stairs', f: f, x: x, w: 1, start: this.now, need: D.v('grid.stairsGameMinutes') };
    this.jobs.push(j); this.events.push({ type: 'stairs-start', f: f, x: x, at: this.now }); return j;
  };

  Grid.prototype.setTime = function (now) {
    this.now = now; var self = this, eps = D.v('engine.epsilon'), done = this.jobs.filter(function (j) { return j.need !== null && now - j.start >= j.need - eps; });
    done.forEach(function (j) {
      self.jobs.splice(self.jobs.indexOf(j), 1);
      if (j.kind === 'dig') { var prevLow = self.lowestLevel(); self.cells[key(j.f, j.x)] = { t: 'open' }; var more = self.jobs.filter(function (o) { return o.kind === 'dig' && o.f === j.f; }).length; self.events.push({ type: 'dig-done', f: j.f, x: j.x, at: now, newDeepest: j.f > prevLow, moreDigsOnLevel: more }); }
      else { self.cells[key(j.f, j.x)] = { t: 'stairs' }; self.events.push({ type: 'stairs-done', f: j.f, x: j.x, at: now }); }
    });
    return done;
  };
  Grid.prototype.cellList = function () { var self = this; return Object.keys(this.cells).sort().map(function (k) { var c = self.cells[k]; return [k, c.t, c.room || 0, c.digging ? 1 : 0]; }); };
  Grid.prototype.toState = function () { return JSON.parse(JSON.stringify({ cells: this.cells, rooms: this.rooms, jobs: this.jobs, nextJob: this.nextJob, now: this.now, stairsX: this.stairsX, entrance: this.entrance })); };
  Grid.fromState = function (st) { var g = new Grid({ empty: true }), s = JSON.parse(JSON.stringify(st)); Object.keys(s).forEach(function (k) { g[k] = s[k]; }); g.entrance = g.rooms.filter(function (r) { return r.id === null; })[0] || null; return g; };
  return { Grid: Grid, widthFor: widthFor, key: key };
});

