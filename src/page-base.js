(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-clock.js'), require('./rules-actions.js'), require('./rules-power.js'), require('./rules-rooms.js'), require('./base-grid.js'), require('./rng.js'));
  else root.DWPageBase = factory(root.DWData, root.DWClock, root.DWActions, root.DWPower, root.DWRooms, root.DWGrid, root.DWRng);
})(typeof self !== 'undefined' ? self : this, function (D, Clock, A, PW, RM, G, Rng) {
  'use strict';
  function minPerTick() { return D.v('clock.gameMinPerRealSec') * D.v('clock.tickRealMs') / D.v('engine.msPerSec'); }
  function settings() {
    return { tickRealMs: D.v('clock.tickRealMs'), tickerHoldMinRealSec: D.v('ticker.holdMinRealSec'), tickerHoldMaxRealSec: D.v('ticker.holdMaxRealSec'), tickerHoldCharsPerSec: D.v('ticker.holdCharsPerSec'),
      tickerMaxWaiting: D.v('ticker.maxWaiting'), tickerMaxWaitRealSec: D.v('ticker.maxWaitRealSec'), tickerTk02MinGapRealSec: D.v('ticker.tk02MinGapRealSec'), tickerShowPlaceholders: D.v('ticker.showPlaceholders') };
  }

  function Base(opts) {
    opts = opts || {};
    this.game = opts.game || new A.Game(opts.seed == null ? 1 : opts.seed); this.world = this.game.world; this.seed = this.game.seed;
    this.grid = opts.grid || new G.Grid({ rooms: this.world.rooms.map(function (r) { return { id: r.id, type: r.type }; }) });
    this.settings = settings(); this.tick = opts.tick || 0; this.menuOpen = false; this.realAccMs = 0; this.log = [];
    this.wave = null; this.zombies = []; this.waveCount = 0; this.stairsX = this.grid.stairsX; this._worldEv = this.world.events.length; this._gridEv = this.grid.events.length;
    if (D.v('page.waves') !== 'none') throw new Error('page.waves: only none is built (M2-Q2 A)');
    this._refresh();
    if (!opts.game) this._event('start', { rooms: this.world.rooms.length, people: this.world.people.length });
  }
  Base.prototype._event = function (type, data) { this.log.push({ tick: this.tick, type: type, data: data || null }); };

  Base.prototype.minPerTick = minPerTick;
  Base.prototype.gameMinutes = function () { return this.tick * minPerTick(); };
  Base.prototype.ticksPerShift = function () { return Math.round(Clock.hoursPerShift() * D.v('engine.minPerHour') / minPerTick()); };
  Base.prototype.ticksPerDay = function () { return this.ticksPerShift() * Clock.shiftsPerDay(); };
  Base.prototype.day = function () { return Math.floor(this.tick / this.ticksPerDay()); };
  Base.prototype.shift = function () { return Math.floor((this.tick % this.ticksPerDay()) / this.ticksPerShift()); };
  Base.prototype.clockText = function () {
    var mph = D.v('engine.minPerHour'), m = Math.floor((this.tick % this.ticksPerDay()) * minPerTick()), hh = Math.floor(m / mph), mm = m % mph;
    return 'Day ' + (this.day() + 1) + '  Shift ' + (this.shift() + 1) + '/' + Clock.shiftsPerDay() + '  ' + (String(hh).length < String(mph).length ? '0' : '') + hh + ':' + (String(mm).length < String(mph).length ? '0' : '') + mm;
  };
  Base.prototype.openMenu = function () { this.menuOpen = true; };
  Base.prototype.closeMenu = function () { this.menuOpen = false; };
  Base.prototype.update = function (realMs) {
    if (this.menuOpen) { this.realAccMs = 0; return 0; }
    this.realAccMs += Math.min(realMs, D.v('engine.msPerSec')); var n = 0, t = this.settings.tickRealMs;
    while (this.realAccMs >= t) { this.realAccMs -= t; this.step(); n++; }
    return n;
  };
  Base.prototype.runTicks = function (n) { for (var i = 0; i < n; i++) this.step(); };
  Base.prototype.step = function () {
    this.tick++; var now = this.gameMinutes(), eps = D.v('engine.epsilon'), mph = D.v('engine.minPerHour'), changed = false;
    this.grid.setTime(now); if (this.grid.events.length !== this._gridEv) changed = true;
    while (this.world.hour < Math.floor(now / mph + eps)) { this._worldHour(); changed = true; }
    this._pullGridEvents();
    if (changed) this._refresh();
  };
  Base.prototype._worldHour = function () {
    var self = this, w = this.world, pending = w.builds.filter(function (b) { return b.kind === 'room' && b.gridJob != null; }).map(function (b) { return b.gridJob; });
    w.stepHour();
    var still = {}; w.builds.forEach(function (b) { if (b.gridJob != null) still[b.gridJob] = true; });
    var done = pending.filter(function (j) { return !still[j]; }), built = w.events.slice(this._worldEv).filter(function (e) { return e.type === 'built'; });
    done.forEach(function (j, i) { if (built[i]) self.grid.finishRoom(j, built[i].room); });
    w.events.slice(this._worldEv).forEach(function (e) {
      if (e.type === 'built') return;
      self._event('w:' + e.type, e);
    });
    this._worldEv = w.events.length;
    if (Clock.isDayStart(w.hour)) this._event('day', { day: Clock.at(w.hour).day + 1, urgent: 0 });
  };
  Base.prototype._pullGridEvents = function () {
    var self = this; this.grid.events.slice(this._gridEv).forEach(function (e) {
      var d = {}; Object.keys(e).forEach(function (k) { if (k !== 'type' && k !== 'at') d[k] = e[k]; }); if (e.roomType) d.type = e.roomType; self._event(e.type, d);
    });
    this._gridEv = this.grid.events.length;
  };

  Base.prototype._refresh = function () {
    var self = this, w = this.world, sh = Clock.at(w.hour).shift;
    this.rooms = this.grid.rooms.map(function (g) {
      var r = g.id === null ? null : w.room(g.id), spec = r ? w.people.filter(function (p) { return p.alive && p.work && p.work.room === r.id; }).map(function (p) { return p.id; }) : [];
      return { id: g.id === null ? 'entrance' : g.id, type: g.type, f: g.f, x: g.x, w: g.w, tier: r ? r.tier : 1, upgraded: !!(r && r.tier > 1), broken: false, manualOff: !!(r && r.manualOff), specialists: spec, world: !!r };
    });
    var home = this.rooms.filter(function (r) { return r.type === 'barracks'; })[0] || this.rooms[0], used = {};
    this.people = w.people.map(function (p) {
      var at = null;
      if (p.alive && !p.passedOut && !p.mission && p.work && p.work.room != null && p.work.shifts.indexOf(sh) >= 0) at = self.rooms.filter(function (r) { return r.id === p.work.room; })[0] || null;
      if (!at) at = home; var k = used[at.id] || 0; used[at.id] = k + 1;
      var v = { id: p.id, f: at.f, x: at.x + (k % at.w), weapons: p.weapons, alive: p.alive, bitten: false, hp: p.health, room: p.work ? p.work.room : null, shiftSlot: p.work && p.work.shifts.length ? p.work.shifts[0] : null,
        specialty: p.work && p.work.room != null ? (w.room(p.work.room) || {}).type || null : null, name: p.name, trait: p.trait, tired: p.tired, passedOut: !!p.passedOut, onShift: at !== home || (p.work && p.work.room === home.id), arrived: true };
      Object.defineProperty(v, 'armed', { enumerable: true, get: function () { return this.weapons.length > 0; } });
      return v;
    });
  };
  Object.defineProperty(Base.prototype, 'cells', { get: function () { var m = new Map(), c = this.grid.cells; Object.keys(c).forEach(function (k) { m.set(k, c[k]); }); return m; } });
  Object.defineProperty(Base.prototype, 'jobs', { get: function () {
    var now = this.gameMinutes(), w = this.world, mph = D.v('engine.minPerHour');
    return this.grid.jobs.map(function (j) {
      var need = j.need, b = j.kind === 'room' ? w.builds.filter(function (q) { return q.gridJob === j.id; })[0] : null;
      if (j.kind === 'room') need = b ? (b.doneAt * mph - j.start) : RM.buildHours() * mph;
      return { id: j.id, kind: j.kind, type: j.type, f: j.f, x: j.x, w: j.w, done: Math.max(0, Math.min(need, now - j.start)), need: need };
    });
  } });
  Base.prototype.cell = function (f, x) { var c = this.grid.cell(f, x); if (c.t === 'room' && c.room === 'entrance') return { t: 'room', room: 'entrance' }; return c; };
  Base.prototype.walkable = function (f, x) { return this.grid.walkable(f, x); };
  Base.prototype.bounds = function () { return this.grid.bounds(); };
  Base.prototype.lowestLevel = function () { return this.grid.lowestLevel(); };
  Base.prototype.room = function (id) { for (var i = 0; i < this.rooms.length; i++) if (this.rooms[i].id === id) return this.rooms[i]; return null; };
  Base.prototype.personById = function (id) { for (var i = 0; i < this.people.length; i++) if (this.people[i].id === id) return this.people[i]; return null; };

  Base.prototype.canDig = function (f, x) { return this.grid.canDig(f, x); };
  Base.prototype.dig = function (f, x) { var j = this.grid.dig(f, x); this._pullGridEvents(); return j; };
  Base.prototype.canPlaceRoom = function (f, x, w) { return this.grid.canPlaceRoom(f, x, w == null ? G.widthFor('other') : w); };
  Base.prototype.buildTypes = function () { return RM.buildTypes(); };
  Base.prototype.canBuild = function (type) { return this.world.canBuild(type); };

  Base.prototype.placeRoom = function (type, f, x) {
    var w = G.widthFor(type); if (!this.grid.canPlaceRoom(f, x, w)) { this.lastWhy = 'no room for it here'; return null; }
    var res = this.game.act('build', { type: type, floor: f }); if (!res || !res.ok) { this.lastWhy = res && res.why; return null; }
    var j = this.grid.reserveRoom(type, f, x, null); res.build.gridJob = j.id; this._pullGridEvents(); this._refresh(); this.lastWhy = null; return j;
  };
  Base.prototype.placeStairs = function (f, x) { var j = this.grid.placeStairs(f, x); this._pullGridEvents(); return j; };

  Base.prototype.staffRoom = function (room, n) {
    var w = this.world, self = this; if (!room || !room.world) throw new Error('not a rules room');
    w.people.forEach(function (p) { if (p.work && p.work.room === room.id) self.game.act('unassign', { pid: p.id }); });
    var free = w.people.filter(function (p) { return p.alive && !p.work; });
    if (free.length < n) { this._refresh(); throw new Error('not enough free people to staff ' + room.type + ': need ' + n + ', free ' + free.length); }
    for (var i = 0; i < n; i++) this.game.act('assign', { pid: free[i].id, rid: room.id, shifts: [i % Clock.shiftsPerDay()] });
    this._refresh();
  };
  Base.prototype.assign = function (pid, rid, shifts) { this.game.act('assign', { pid: pid, rid: rid, shifts: shifts }); this._refresh(); return true; };
  Base.prototype.unassign = function (pid) { this.game.act('unassign', { pid: pid }); this._refresh(); return true; };
  Base.prototype.upgrade = function (rid) { var r = this.game.act('upgrade', { rid: rid }); this._refresh(); return r; };
  Base.prototype.destroy = function (rid) { var r = this.game.act('destroy', { rid: rid }); if (r && r.ok) this.grid.removeRoom(rid); this._pullGridEvents(); this._refresh(); return r; };
  Base.prototype.shutOff = function (rid, off) { this.game.act('shutoff', { rid: rid, off: !!off }); this._refresh(); return true; };
  Base.prototype.startWave = function () { return null; };

  Base.prototype.power = function () {
    var w = this.world, s = Clock.at(w.hour).shift, res = PW.resolve(w.powerRooms(s), { next: function () { return 0; } }), used = 0;
    res.rooms.forEach(function (o) { used += o.draw; });
    return { made: res.supply, used: used, net: res.supply - used, state: res.state, rooms: res.rooms };
  };
  Base.prototype.snapshot = function () { return { tick: this.tick, world: this.world.snapshot(), cells: this.grid.cellList(), jobs: this.grid.jobs.map(function (j) { return [j.id, j.kind, j.f, j.x, j.start]; }) }; };

  Base.prototype.saveText = function () { var o = JSON.parse(this.game.save()); o.page = { tick: this.tick, grid: this.grid.toState() }; return JSON.stringify(o); };
  Base.load = function (text) {
    var o = JSON.parse(text), g = A.Game.load(text);
    if (!o.page || !o.page.grid || typeof o.page.tick !== 'number') throw new Error('save refused: no base grid in the save');
    return new Base({ game: g, grid: G.Grid.fromState(o.page.grid), tick: o.page.tick });
  };
  return { Base: Base, SAVE_KEY: A.SAVE_KEY, OLD_SAVE_KEY: D.v('page.oldSaveKey'), settings: settings };
});

