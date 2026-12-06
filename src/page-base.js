(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-clock.js'), require('./rules-actions.js'), require('./rules-power.js'), require('./rules-rooms.js'), require('./base-grid.js'), require('./rng.js'), require('./rules-food.js'));
  else root.DWPageBase = factory(root.DWData, root.DWClock, root.DWActions, root.DWPower, root.DWRooms, root.DWGrid, root.DWRng, root.DWFood);
})(typeof self !== 'undefined' ? self : this, function (D, Clock, A, PW, RM, G, Rng, FDmod) {
  'use strict';
  function minPerTick() { return D.v('clock.gameMinPerRealSec') * D.v('clock.tickRealMs') / D.v('engine.msPerSec'); }
  function settings() {
    return { tickRealMs: D.v('clock.tickRealMs'), tickerHoldMinRealSec: D.v('ticker.holdMinRealSec'), tickerHoldMaxRealSec: D.v('ticker.holdMaxRealSec'), tickerHoldCharsPerSec: D.v('ticker.holdCharsPerSec'),
      tickerMaxWaiting: D.v('ticker.maxWaiting'), tickerMaxWaitRealSec: D.v('ticker.maxWaitRealSec'), tickerTk02MinGapRealSec: D.v('ticker.tk02MinGapRealSec'), tickerShowPlaceholders: D.v('ticker.showPlaceholders') };
  }

  function swapStart(list) {
    var i = -1, j = -1; list.forEach(function (r, n) { if (r.type === 'command center') i = n; else if (r.type === 'barracks') j = n; });
    if (i < 0 || j < 0) return list; var out = list.slice(); out[i] = list[j]; out[j] = list[i]; return out;
  }
  function Base(opts) {
    opts = opts || {};
    this.game = opts.game || new A.Game(opts.seed == null ? 1 : opts.seed); this.world = this.game.world; this.seed = this.game.seed;
    this.grid = opts.grid || new G.Grid({ rooms: swapStart(this.world.rooms.map(function (r) { return { id: r.id, type: r.type }; })) });
    this.settings = settings(); this.tick = opts.tick || 0; this.menuOpen = false; this.realAccMs = 0; this.log = [];
    this.squadSize = D.v('loadout.squadSize'); this.squad = (opts.squad || []).slice(0, this.squadSize); while (this.squad.length < this.squadSize) this.squad.push(null);
    this.loadout = opts.loadout || {};
    var lo = this.loadout; Object.keys(lo).forEach(function (id) { if (lo[id] && lo[id].sidearm === 'melee') lo[id].sidearm = 'baton'; });
    this.trips = {}; this.wave = null; this.zombies = []; this.waveCount = 0; this.stairsX = this.grid.stairsX; this._worldEv = this.world.events.length; this._gridEv = this.grid.events.length;
    if (D.v('page.waves') !== 'none') throw new Error('page.waves: only none is built (M2-Q2 A)');
    if (!opts.game) this.assignStarters();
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

  Base.prototype.allDead = function () { var p = this.world.people; return p.length > 0 && !p.some(function (q) { return q.alive; }); };

  Base.prototype.update = function (realMs, speed) {
    if (this.menuOpen) { this.realAccMs = 0; return 0; }
    this.realAccMs += Math.max(0, Math.min(realMs, D.v('engine.msPerSec'))) * (speed > 1 ? speed : 1); var n = 0, t = this.settings.tickRealMs;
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
      if (e.type === 'meal') self._startTrip(e.person, 'food');
      if (e.type === 'built') return;
      self._event('w:' + e.type, e);
    });
    this._worldEv = w.events.length;
    this._tripsHour();
    if (Clock.isDayStart(w.hour)) this._event('day', { day: Clock.at(w.hour).day + 1, urgent: 0 });
  };

  Base.prototype.tripRoomType = function (kind, types) { return FDmod.roomFor(kind, types); };
  Base.prototype._startTrip = function (pid, kind) {
    var now = this.tick * this.settings.tickRealMs, old = this.trips[pid]; if (old && now - old.t0 < D.v('hunger.rules').tripKeepMs) return;
    this.trips[pid] = { kind: kind, t0: now, plan: undefined };
  };
  Base.prototype._tripsHour = function () {
    var self = this, w = this.world, at = Clock.at(w.hour), per = Clock.shiftsPerDay();
    if (at.hourInShift === 0) w.people.forEach(function (p) {
      if (!p.alive || p.mission || !p.work || p.work.room == null) return;
      if (p.work.shifts.indexOf(at.shift) < 0 && p.work.shifts.indexOf((at.shift + per - 1) % per) >= 0) self._startTrip(p.id, 'sleep');
    });
  };
  Base.prototype._pullGridEvents = function () {
    var self = this; this.grid.events.slice(this._gridEv).forEach(function (e) {
      var d = {}; Object.keys(e).forEach(function (k) { if (k !== 'type' && k !== 'at') d[k] = e[k]; }); if (e.roomType) d.type = e.roomType; self._event(e.type, d);
    });
    this._gridEv = this.grid.events.length;
  };

  Base.prototype._refresh = function () {
    var self = this, w = this.world, sh = Clock.at(w.hour).shift; this._syncStarters(); if (this.loadout) this.syncLockUp();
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
        specialty: p.work && p.work.room != null ? (w.room(p.work.room) || {}).type || null : null, name: p.name, trait: p.trait, tired: p.tired, hunger: p.hunger, trip: self.trips[p.id] || null, passedOut: !!p.passedOut, onShift: at !== home || (p.work && p.work.room === home.id), arrived: true };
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
  Base.prototype.roomCost = function (type) { try { return RM.baseCost(type); } catch (e) { return null; } };
  Base.prototype.seedFillingWarn = function () { return !!(this.world.seedCrowdsFood && this.world.seedCrowdsFood()); };

  Base.prototype.placeRoom = function (type, f, x) {
    var w = G.widthFor(type); if (!this.grid.canPlaceRoom(f, x, w)) { this.lastWhy = 'no room for it here'; return null; }
    var res = this.game.act('build', { type: type, floor: f }); if (!res || !res.ok) { this.lastWhy = res && res.why; return null; }
    var j = this.grid.reserveRoom(type, f, x, null); res.build.gridJob = j.id; this._pullGridEvents(); this._refresh(); this.lastWhy = null; return j;
  };

  Base.prototype.needsClear = function (f, x) { var c = this.grid.cell(f, x); return f > 0 && c.t === 'open' && !c.cleared; };
  Base.prototype.footprintClear = function (f, x, w) { for (var i = 0; i < w; i++) if (this.needsClear(f, x + i)) return false; return true; };
  Base.prototype.cleanupDays = function () { return Math.round(RM.cleanupHours() / Clock.hoursPerDay()); };
  Base.prototype.starterAt = function (f, x) { var c = this.grid.cell(f, x); return c.starter == null ? null : c.starter; };
  Base.prototype.starterState = function (i) { var c = this.world.cleanups[i]; return c ? c.state : null; };
  Base.prototype.starterHoursLeft = function (i) { var c = this.world.cleanups[i]; return c && c.state === 'working' ? Math.max(0, c.doneAt - this.world.hour) : 0; };
  Base.prototype.starterDaysLeft = function (i) { return Math.ceil(this.starterHoursLeft(i) / Clock.hoursPerDay()); };
  Base.prototype.canClear = function (f, x) {
    if (!this.needsClear(f, x)) return { ok: false, why: 'nothing to clear here' };
    var i = this.starterAt(f, x);
    if (i == null) return { ok: true, kind: 'free', gain: 0 };
    var st = this.starterState(i);
    if (st === 'working') return { ok: false, kind: 'starter', starter: i, why: 'Being cleaned: ' + this.starterDaysLeft(i) + ' days left', hoursLeft: this.starterHoursLeft(i) };
    return { ok: st === 'idle', kind: 'starter', starter: i, gain: D.v('cleanup.yieldPerRoom') };
  };
  Base.prototype.clearCell = function (f, x) {
    var c = this.canClear(f, x); if (!c.ok) { this.lastWhy = c.why || null; return c; }
    if (c.kind === 'starter') { var r = this.game.act('cleanup', { i: c.starter }); if (!r || !r.ok) { this.lastWhy = r && r.why; return { ok: false, why: r && r.why }; } this._event('cleanup-start', { starter: c.starter }); }
    else { this.grid.cells[G.key(f, x)].cleared = true; this._event('cleared', { f: f, x: x }); }
    this.lastWhy = null; this._refresh(); return c;
  };

  Base.prototype._syncStarters = function () {
    var self = this, g = this.grid;
    Object.keys(g.cells).forEach(function (k) { var c = g.cells[k]; if (c.starter != null && !c.cleared && self.starterState(c.starter) === 'done') c.cleared = true; });
  };

  Base.prototype.assignStarters = function () {
    var self = this, n = D.v('cleanup.starterRooms'), w = G.widthFor('other'), sx = this.grid.stairsX, placed = 0, taken = {};
    Object.keys(this.grid.cells).forEach(function (k) { var c = self.grid.cells[k]; if (c.starter != null) taken[c.starter] = true; });
    for (var i = 0; i < n; i++) {
      if (taken[i] || this.starterState(i) === 'done') continue;
      var done = false;
      for (var f = 1; f <= D.v('grid.startFloorsBelow') && !done; f++) for (var d = 1; d <= D.v('grid.startOpenCells') + w && !done; d++) [sx + d, sx - d - w + 1].forEach(function (x) {
        if (done) return; for (var j = 0; j < w; j++) { var c = self.grid.cell(f, x + j); if (c.t !== 'open' || c.starter != null || self.grid._busy(f, x + j)) return; }
        for (j = 0; j < w; j++) { var cc = self.grid.cells[G.key(f, x + j)]; cc.starter = i; cc.cleared = false; } done = true; placed++;
      });
    }
    this._syncStarters(); return placed;
  };
  Base.prototype.clearAllDebris = function () { var g = this.grid; Object.keys(g.cells).forEach(function (k) { if (g.cells[k].t === 'open') g.cells[k].cleared = true; }); };

  Base.prototype.population = function () { return this.world.people.filter(function (p) { return p.alive; }).length; };
  Base.prototype.missionsWon = function () { return (this.world.missions || []).filter(function (m) { return m.resolved && m.result && m.result.success; }).length; };
  Base.prototype.typeUnlocked = function (type) {
    var map = D.proposed('unlock.roomTiers'), n = map[type], w = this.world;
    if (type === 'engineering' && (w.hasBuilt(type) || w.hasBuilds(type))) return { ok: false, tier: n ? n.tier : 1, why: 'already built' };
    if (!n) return { ok: true, tier: 1 };
    var need = n.noPop ? 0 : D.v(n.pop);
    if (this.population() < need) return { ok: false, tier: n.tier, why: 'needs ' + need + ' people' };
    if (n.mission && this.missionsWon() < 1) return { ok: false, tier: n.tier, why: 'needs a completed mission' };
    if (n.research && !w.research.done[n.research]) return { ok: false, tier: n.tier, why: 'needs research' };
    if (n.built && !w.rooms.some(function (r) { return r.type === n.built; })) return { ok: false, tier: n.tier, why: 'needs a ' + n.built };
    return { ok: true, tier: n.tier };
  };
  Base.prototype.openTypes = function (types) { var self = this; return types.filter(function (t) { return self.typeUnlocked(t).ok; }); };

  Base.prototype.hasLockUp = function () { return this.world.rooms.some(function (r) { return r.type === 'command center' && r.tier > 1; }); };
  Base.prototype.weaponStore = function () { return D.v('lockUp.access') && this.hasLockUp() ? 'lockup' : 'barracks'; };
  Base.prototype.canCarry = function (pid) {
    var p = this._who(pid), w = this.world; if (!p || !p.alive) return false; if (!this.hasLockUp()) return true;
    var r = p.work && p.work.room != null ? w.room(p.work.room) : null;
    return !!(p.soldier || p.role === 'soldier' || (r && (r.type === 'armory' || r.type === 'entrance')));
  };
  Base.prototype.soldiers = function () { var self = this; return this.world.people.filter(function (p) { return p.alive && !p.mission && self.canCarry(p.id); }).map(function (p) { return p.id; }); };

  Base.prototype.syncLockUp = function () {
    var self = this, out = []; Object.keys(this.loadout).forEach(function (id) { if (!self.canCarry(+id) && (self.loadout[id].rifle || self.loadout[id].sidearm)) { delete self.loadout[id]; out.push(+id); } });
    if (out.length) this._event('weapons-returned', { people: out }); return out;
  };

  Base.prototype.attackGrab = function () {
    var self = this, got = []; if (this.hasLockUp()) return got;
    this.world.people.forEach(function (p) {
      if (!p.alive || p.mission) return; var k = self.kitOf(p.id); if (k.rifle || k.sidearm) return;
      var item = ['rifle', 'handgun', 'baton'].filter(function (it) { return self.stockFree(it) > 0; })[0]; if (!item) return;
      var r = self.equipKit(p.id, item === 'rifle' ? 'rifle' : 'sidearm', item); if (r.ok) { self.loadout[p.id].grabbed = true; got.push(p.id); }
    });
    if (got.length) this._event('attack-grab', { people: got }); return got;
  };
  Base.prototype.attackEnd = function () {
    var self = this, back = []; Object.keys(this.loadout).forEach(function (id) { if (self.loadout[id].grabbed) { delete self.loadout[id]; back.push(+id); } });
    if (back.length) this._event('attack-return', { people: back }); return back;
  };
  Base.prototype._who = function (id) { return this.world.people.filter(function (p) { return p.id === id; })[0] || null; };
  Base.prototype.kitOf = function (pid) { var k = this.loadout[pid]; return { rifle: !!(k && k.rifle), sidearm: (k && k.sidearm) || null, armor: (k && k.armor) || null }; };
  Base.prototype.stockUsed = function (item) {
    var self = this, n = 0;
    Object.keys(this.loadout).forEach(function (id) { var k = self.loadout[id]; var q = self._who(+id); if (!q || !q.alive) return; if (item === 'rifle' ? k.rifle : (item === 'scrap' || item === 'plate') ? k.armor === item : k.sidearm === item) n++; });
    return n;
  };
  Base.prototype.stockTotal = function (item) { var a = D.proposed('loadout.armorStock'); return item in a ? a[item] : D.v('loadout.stock')[item]; };
  Base.prototype.stockFree = function (item) { return this.stockTotal(item) - this.stockUsed(item); };
  Base.prototype.equipKit = function (pid, slot, item) {
    var slots = Object.assign({ armor: Object.keys(D.proposed('loadout.armorStock')) }, D.proposed('loadout.slots2')), p = this._who(pid);
    if (!p || !p.alive) return { ok: false, why: 'no such soldier' };
    if (item !== null && !this.canCarry(pid)) return { ok: false, why: 'only soldiers and security can take gear from the Lock Up' };
    if (!slots[slot]) return { ok: false, why: 'no slot ' + slot };
    var k = this.kitOf(pid);
    if (item === null) { if (slot === 'rifle') k.rifle = false; else if (slot === 'armor') k.armor = null; else k.sidearm = null; this.loadout[pid] = k; return { ok: true }; }
    if (slots[slot].indexOf(item) < 0) return { ok: false, why: 'a ' + item + ' does not go in the ' + slot + ' slot' };
    var has = slot === 'rifle' ? k.rifle : slot === 'armor' ? k.armor === item : k.sidearm === item; if (has) return { ok: true };
    if (this.stockFree(item) < 1) return { ok: false, why: 'none left in the ' + this.weaponStore() + ': all ' + this.stockTotal(item) + ' ' + item + (slot === 'armor' ? ' vests' : 's') + ' are carried' };
    if (slot === 'rifle') k.rifle = true; else if (slot === 'armor') k.armor = item; else k.sidearm = item;
    this.loadout[pid] = k; return { ok: true };
  };

  Base.prototype.squadIds = function () { return this.squad.filter(function (x) { return x != null; }); };
  Base.prototype.squadFree = function () { var self = this; return this.world.people.filter(function (p) { return p.alive && !p.mission && self.canCarry(p.id) && self.squad.indexOf(p.id) < 0; }).map(function (p) { return p.id; }); };
  Base.prototype.assignSquad = function (slot, pid) {
    if (!(slot >= 0 && slot < this.squadSize)) return { ok: false, why: 'no such slot' };
    if (this.squad[slot] != null) return { ok: false, why: 'that slot is taken' };
    if (this.squad.indexOf(pid) >= 0) return { ok: false, why: 'already in the squad' };
    var p = this._who(pid); if (!p || !p.alive || p.mission) return { ok: false, why: 'not available' };
    if (!this.canCarry(pid)) return { ok: false, why: 'only soldiers and security can join once the Lock Up exists' };
    this.squad[slot] = pid; this._event('squad-assign', { slot: slot, pid: pid }); return { ok: true };
  };
  Base.prototype.removeSquad = function (slot) {
    var pid = this.squad[slot]; if (pid == null) return { ok: false, why: 'empty slot' };
    this.squad[slot] = null; delete this.loadout[pid]; this._event('squad-remove', { slot: slot, pid: pid }); return { ok: true, pid: pid };
  };

  Base.prototype.missionWarning = function (type) { var self = this; return this.world.missionWarning(this.squadIds().map(function (i) { return self.world.person(i); }), type); };

  Base.prototype.idleStaff = function () { return this.world.idleStaff(); };
  Base.prototype.sendSquad = function (type) {
    var ids = this.squadIds(); if (!ids.length) return { ok: false, why: 'the squad is empty' };
    var self = this, tiers = D.proposed('placeholder.gear.armorTier'); ids.forEach(function (i) { var k = self.kitOf(i), q = self.world.person(i); q.gearTier = (k.armor && tiers[k.armor]) || 1; });
    var r = this.game.act('pickmission', { pids: ids, type: type }); this._refresh();
    if (r && r.ok) { var self = this; this.squad = this.squad.map(function () { return null; }); this._event('squad-sent', { pids: ids, type: type }); }
    return r;
  };
  Base.prototype.rename = function (pid, name) { var r = this.game.act('rename', { pid: pid, name: name }); this._refresh(); return r; };
  Base.prototype.placeStairs = function (f, x) { if (!(f > 0)) { this.lastWhy = 'no stairs on the surface'; return null; } var j = this.grid.placeStairs(f, x); this._pullGridEvents(); if (j) this.lastWhy = null; return j; };

  Base.prototype.staffRoom = function (room, n) {
    var w = this.world, self = this; if (!room || !room.world) throw new Error('not a rules room');
    w.people.forEach(function (p) { if (p.work && p.work.room === room.id) self.game.act('unassign', { pid: p.id }); });
    var free = w.people.filter(function (p) { return p.alive && !p.work; });
    if (free.length < n) { this._refresh(); throw new Error('not enough free people to staff ' + room.type + ': need ' + n + ', free ' + free.length); }
    for (var i = 0; i < n; i++) this.game.act('assign', { pid: free[i].id, rid: room.id, shifts: [i % Clock.shiftsPerDay()] });
    this._refresh();
  };

  Base.prototype.migrateBarracks = function () {
    var self = this, w = this.world, out = [];
    w.people.forEach(function (p) { var r = p.work && p.work.room != null ? w.room(p.work.room) : null; if (r && r.type === 'barracks') { self.game.act('unassign', { pid: p.id }); out.push(p.id); } });
    if (out.length) this._event('barracks-unassigned', { people: out }); this._refresh(); return out;
  };
  Base.prototype.assign = function (pid, rid, shifts) { this.game.act('assign', { pid: pid, rid: rid, shifts: shifts }); this._refresh(); return true; };

  Base.prototype.hasBuilder = function () { var w = this.world, n = 0; for (var s = 0; s < Clock.shiftsPerDay(); s++) n += w.buildersOn(s).length; return n > 0; };
  Base.prototype.freeEngineer = function () { return this.world.people.filter(function (p) { return p.alive && !p.work && !p.mission && !p.imprisoned && !p.passedOut; })[0] || null; };
  Base.prototype.shiftEngineer = function () {
    var w = this.world, best = null, bn = -1;
    w.people.forEach(function (p) {
      if (!p.alive || p.mission || p.imprisoned || p.passedOut || !p.work || p.work.room == null || p.work.build) return;
      var rm = w.room(p.work.room); if (!rm || rm.type === 'power plant') return; var n = w.workersOn(rm, p.work.shifts[0]).length;
      if (n > bn) { bn = n; best = p; }
    });
    return best;
  };
  Base.prototype.pickEngineer = function () { return this.freeEngineer() || this.shiftEngineer(); };
  Base.prototype.builderShift = function (p) { var w = this.world, per = Clock.shiftsPerDay(), start = p && p.work && p.work.shifts && p.work.shifts.length ? p.work.shifts[0] : null; if (start != null) return start; var best = 0, bn = Infinity; for (var s = 0; s < per; s++) { var n = w.buildersOn(s).length; if (n < bn) { bn = n; best = s; } } return best; };
  Base.prototype.autoBuilder = function () { var p = this.pickEngineer(); if (!p) return null; var r = this.game.act('startbuilder', { pid: p.id, shift: this.builderShift(p) }); this._refresh(); return r && r.ok ? { p: p, vacated: r.vacated } : null; };
  Base.prototype.assignBuilder = function (pid, shifts) { var r = this.game.act('builder', { pid: pid, shifts: shifts }); this._refresh(); return r; };
  Base.prototype.unassign = function (pid) { this.game.act('unassign', { pid: pid }); this._refresh(); return true; };
  Base.prototype.upgrade = function (rid) { var r = this.game.act('upgrade', { rid: rid }); this._refresh(); return r; };
  Base.prototype.destroy = function (rid) { var r = this.game.act('destroy', { rid: rid }); if (r && r.ok) this.grid.removeRoom(rid); this._pullGridEvents(); this._refresh(); return r; };
  Base.prototype.shutOff = function (rid, off) { this.game.act('shutoff', { rid: rid, off: !!off }); this._refresh(); return true; };
  Base.prototype.startWave = function () { return null; };

  Base.prototype.power = function () {
    var w = this.world, res = w.powerState(), used = 0;
    res.rooms.forEach(function (o) { used += o.draw; });
    return { made: res.supply, used: used, net: res.supply - used, state: res.state, rooms: res.rooms, priority: res.priority };
  };
  Base.prototype.snapshot = function () { return { tick: this.tick, world: this.world.snapshot(), cells: this.grid.cellList(), jobs: this.grid.jobs.map(function (j) { return [j.id, j.kind, j.f, j.x, j.start]; }) }; };

  Base.prototype.saveText = function () { var o = JSON.parse(this.game.save()); o.page = { tick: this.tick, v11: 1, grid: this.grid.toState(), loadout: JSON.parse(JSON.stringify(this.loadout)), squad: this.squad.slice() }; return JSON.stringify(o); };
  Base.load = function (text) {
    var o = JSON.parse(text), g = A.Game.load(text);
    if (!o.page || !o.page.grid || typeof o.page.tick !== 'number') throw new Error('save refused: no base grid in the save');
    var b = new Base({ game: g, grid: G.Grid.fromState(o.page.grid), tick: o.page.tick, loadout: o.page.loadout || {}, squad: o.page.squad || [] });
    if (!o.page.v11) { b.clearAllDebris(); b.assignStarters(); b._event('migrated-0.11', {}); }
    b.migrateBarracks(); return b;
  };
  return { Base: Base, SAVE_KEY: A.SAVE_KEY, OLD_SAVE_KEY: D.v('page.oldSaveKey'), settings: settings };
});

