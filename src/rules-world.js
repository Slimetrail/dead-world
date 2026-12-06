(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js'), require('./rules-clock.js'), require('./rules-staffing.js'), require('./rules-power.js'), require('./rules-break.js'), require('./rules-tired.js'), require('./rules-grime.js'), require('./rules-food.js'), require('./rules-health.js'), require('./rules-mission.js'), require('./rules-storage.js'));
  else root.DWWorld = factory(root.DWData, root.DWRng, root.DWClock, root.DWStaffing, root.DWPower, root.DWBreak, root.DWTired, root.DWGrime, root.DWFood, root.DWHealth, root.DWMission, root.DWStorage);
})(typeof self !== 'undefined' ? self : this, function (D, Rng, Clock, ST, PW, BR, TI, GR, FD, HE, MI, SG) {
  'use strict';
  var TRAITS = function () { return Object.keys(D.v('break.startByTrait')); };
  var STARTER = ['command center', 'medical', 'power plant', 'hydroponics', 'barracks'];

  function dayHarvestHours(farmerShifts) {
    var top = 0, sum = 0;
    farmerShifts.forEach(function (x) { if (x > 0) { sum += x; if (x > top) top = x; } });
    if (!(sum > 0)) return 0;
    return FD.perFarmerDay() * (top + D.v('hydro.extraShiftSpeed') * (sum - top));
  }
  function World(opts) {
    opts = opts || {};
    this.seed = opts.seed == null ? 1 : opts.seed;
    this.rng = Rng.make(this.seed); this.hour = 0; this.events = [];
    this.rooms = []; this.people = []; this.nextId = 1;
    var self = this;
    (opts.rooms || STARTER).forEach(function (t) { self.addRoom(t, 0); });
    var n = opts.people == null ? D.v('start.people') : opts.people, tr = TRAITS();
    for (var i = 0; i < n; i++) this.addPerson(tr[this.rng.int(tr.length)]);
    this.food = FD.startStock(); this.seedPct = D.v('seed.default');

    var SR = D.v('seed.replant'); this.seedStock = SR.startPackets; this.seedViability = SR.startViability; this.seedHybrid = 0; this.seedPending = []; this.crop = { cycleDay: 0, plantedFrac: 1, hybrid: 0, cycleRaw: 0 }; this.hyDarkRun = 0; this.plantDownHours = 0; this.seedShift = [0, 0, 0];
    this.hungryPersonDays = 0; this.dayShort = 0;
    this.riot = { riot: false, notedUnderFive: {} };
    this.stats = { blackoutHours: 0, overdrawHours: 0, hours: 0 };
    this.lastPower = null; this.supplyLog = []; this.farmShift = [0, 0, 0]; this.dayLog = [];
    this.powerMem = { lastDark: {}, reserve: {}, litRun: {} }; this.medShifts = {}; this.guardShifts = [false, false, false];
  }
  World.prototype.addRoom = function (type, floor, tier) {
    var r = { id: this.nextId++, type: type, floor: floor || 0, tier: tier || 1, slotUpgrades: 0, grime: 0, manualOff: false, extraPresent: [0, 0, 0], trainees: 0, occupants: 0, items: {} };
    this.rooms.push(r); return r;
  };
  World.prototype.addPerson = function (trait) {
    var p = { id: this.nextId++, trait: trait, alive: true, weapons: [], tired: 0, passedOut: null, ration: 'full', work: null, role: 'civilian', combat: null, sprites: { side: 'r8' } };
    BR.init(p); HE.init(p); FD.hungerInit(p); this.people.push(p); return p;
  };
  World.prototype.room = function (id) { for (var i = 0; i < this.rooms.length; i++) if (this.rooms[i].id === id) return this.rooms[i]; return null; };
  World.prototype.roomOfType = function (type) { return this.rooms.filter(function (r) { return r.type === type; })[0] || null; };

  World.prototype.assign = function (p, roomId, shifts) { p.work = { room: roomId, floor: null, shifts: shifts.slice() }; p.role = 'worker'; };
  World.prototype.assignMaintenance = function (p, floor, shifts) { p.work = { room: null, floor: floor, shifts: shifts.slice() }; p.role = 'maintenance'; };
  World.prototype.unassign = function (p) { p.work = null; p.role = 'civilian'; };

  World.prototype.setSeedShare = function (pct) { if (D.v('seed.presets').indexOf(pct) < 0) throw new Error('seed share must be one of the presets'); this.seedPct = pct; };
  World.prototype.log = function (ev) { ev.hour = this.hour; this.events.push(ev); return ev; };
  World.prototype.logAll = function (evs) { var s = this; evs.forEach(function (e) { s.log(e); }); };

  World.prototype.workersOn = function (r, s) {
    var cap = ST.slots(r.type, r.slotUpgrades);
    return this.people.filter(function (p) { return p.alive && !p.mission && !p.imprisoned && !p.passedOut && p.work && p.work.room === r.id && p.work.shifts.indexOf(s) >= 0; }).slice(0, cap);
  };

  World.prototype.idleStaff = function () {
    var out = [], self = this, per = Clock.shiftsPerDay();
    this.rooms.forEach(function (r) {
      var cap = ST.slots(r.type, r.slotUpgrades);
      for (var s = 0; s < per; s++) {
        var who = self.people.filter(function (p) { return p.alive && !p.mission && !p.passedOut && p.work && p.work.room === r.id && p.work.shifts.indexOf(s) >= 0; });
        if (who.length > cap) out.push({ room: r.id, type: r.type, shift: s, slots: cap, assigned: who.length, idle: who.length - cap, people: who.slice(cap).map(function (p) { return p.id; }) });
      }
    });
    return out;
  };

  World.prototype.missionPowerWarning = function (people, hours) {
    var self = this, per = Clock.shiftsPerDay(), going = {}, covered = {}, h;
    people.forEach(function (p) { going[p.id] = true; });
    for (h = 0; h < hours && Object.keys(covered).length < per; h++) covered[Clock.at(this.hour + h).shift] = true;
    var bad = [], drops = [], before = 0, after = 0;
    Object.keys(covered).map(Number).sort().forEach(function (s) {
      var b = 0, a = 0;
      self.rooms.forEach(function (r) {
        if (r.type !== 'power plant') return;
        var w = self.workersOn(r, s); b += PW.plantOutput({ type: r.type, tier: r.tier, slotUpgrades: r.slotUpgrades, workers: w.length });
        a += PW.plantOutput({ type: r.type, tier: r.tier, slotUpgrades: r.slotUpgrades, workers: w.filter(function (p) { return !going[p.id]; }).length });
      });
      if (b > 0 && a <= 0) { bad.push(s); before = Math.max(before, b); }
      else if (a < b) drops.push({ shift: s, from: b, to: a });
    });
    if (!bad.length && !drops.length) return null;
    var dropText = drops.length ? 'Warning: this team includes a power plant worker. Power will drop on ' + drops.map(function (d) { return 'shift ' + (d.shift + 1) + ' from ' + d.from + ' to ' + d.to; }).join(', ') + ' until they are back.' : '';
    if (!bad.length) return { kind: 'powerDrop', shifts: [], drops: drops, hours: hours, supplyBefore: drops[0].from, supplyAfter: drops[0].to, text: dropText };
    return { kind: 'blackout', shifts: bad, drops: drops, hours: hours, supplyBefore: before, supplyAfter: after, text: 'Warning: this team includes the only power plant worker on shift ' + bad.map(function (s) { return s + 1; }).join(', ') + '. The base will have no power on ' + (bad.length > 1 ? 'those shifts' : 'that shift') + ' until they are back.' + (dropText ? ' ' + dropText.replace('Warning: this team includes a power plant worker. ', '') : '') };
  };

  World.prototype.effectiveWorkers = function (list) { return list.reduce(function (a, p) { return a + FD.workMult(FD.hungerEnsure(p), 1); }, 0); };
  World.prototype.maintenanceOn = function (floor, s) {
    var cap = ST.maintenancePerFloorShift();
    return this.people.filter(function (p) { return p.alive && !p.passedOut && p.role === 'maintenance' && p.work && p.work.floor === floor && p.work.shifts.indexOf(s) >= 0; }).slice(0, cap);
  };

  World.prototype.plantWorkersNow = function () { var s = Clock.at(this.hour).shift, self = this; return this.rooms.filter(function (r) { return r.type === 'power plant'; }).reduce(function (a, r) { return a + self.workersOn(r, s).length; }, 0); };
  World.prototype.missionGateOpen = function () { return MI.gateOpen(this.plantWorkersNow()); };
  World.prototype.sendOnMission = function (people, hours) {
    if (!this.missionGateOpen()) { this.log({ type: 'missionRefused', reason: 'plant offline on this shift' }); return false; }
    var until = this.hour + hours, self = this;

    people.forEach(function (p) {
      var need = FD.rationAmount(FD.tierOf(p)) * hours / Clock.hoursPerDay(), take = Math.min(self.food, need);
      self.food -= take; p.mission = { until: until, rations: take }; if (take > 0) self.log({ type: 'rationsTaken', person: p.id, amount: take });
    }); this.log({ type: 'missionSent', people: people.map(function (p) { return p.id; }), until: until }); return true;
  };

  World.prototype._returnMissions = function () {
    var self = this, back = this.people.filter(function (p) { return p.mission && self.hour >= p.mission.until; });
    function teamOf(p) { var ms = self.missions || []; for (var k = ms.length - 1; k >= 0; k--) if (ms[k].people.indexOf(p.id) >= 0) return ms[k].people; return [p.id]; }
    back.forEach(function (p) {
      var left = p.mission.rations || 0; p.mission = null;
      if (p.alive !== false) { if (left > 0) { self.food += left; self.log({ type: 'rationsReturned', person: p.id, amount: left }); } self.log({ type: 'missionReturned', person: p.id }); return; }
      var team = teamOf(p), mate = back.filter(function (q) { return q !== p && q.alive !== false && team.indexOf(q.id) >= 0; })[0];
      if (mate && left > 0) { self.food += left; self.log({ type: 'rationsReturned', person: mate.id, amount: left, carriedFor: p.id }); }
    });
  };

  World.prototype.powerState = function () {
    var s = Clock.at(this.hour).shift, rooms = this.powerRooms(s), lp = this.lastPower;
    if (lp && rooms.every(function (r) { return lp.rooms.some(function (o) { return o.id === r.id; }); })) return lp;
    var mem = JSON.parse(JSON.stringify(this.powerMem || { lastDark: {}, reserve: {} }));
    return PW.resolve(rooms, Rng.make(this.pickSeed || 0), { hour: this.hour, lastDark: mem.lastDark || {}, reserve: mem.reserve || {}, litRun: mem.litRun || {}, darkRun: mem.darkRun || {}, darkDay: mem.darkDay || null });
  };
  World.prototype.powerRooms = function (s) {
    var self = this;
    var down = this.plantDownHours > 0;
    return this.rooms.map(function (r) { var off = down && r.type === 'power plant'; return { id: r.id, type: r.type, tier: r.tier, slotUpgrades: r.slotUpgrades, workers: off ? 0 : self.workersOn(r, s).length, effWorkers: off ? 0 : self.effectiveWorkers(self.workersOn(r, s)), faultDown: off || undefined, trainees: r.trainees, occupants: r.occupants, items: r.items, manualOff: r.manualOff }; });
  };

  World.prototype._generatorHour = function (at) {
    var G = D.v('power.generatorFault'), self = this;
    if (this.plantDownHours > 0) { this.plantDownHours -= 1; if (this.plantDownHours === 0) this.log({ type: 'generatorRepaired' }); return; }
    var plants = this.rooms.filter(function (r) { return r.type === 'power plant' && self.workersOn(r, at.shift).length > 0; }); if (!plants.length) return;
    var grime = Math.max.apply(null, plants.map(function (r) { return Math.max(0, Math.min(D.v('engine.percent'), r.grime || 0)); }));
    var chance = 1 - Math.exp(-G.failToRunPerHour * (1 + G.failGrimeMult * grime / D.v('engine.percent')));
    if (Rng.make(this.seed + D.v('engine.salt.generator') + this.hour).next() < chance) { this.plantDownHours = G.repairHours; this.log({ type: 'generatorFault', grime: grime, chance: chance, repairHours: G.repairHours }); }
  };

  World.prototype._hungerHour = function (at) {
    var self = this;
    this.people.forEach(function (p) {
      if (!p.alive) return; FD.hungerEnsure(p); FD.hungerDrop(p);
      if (p.mission) {
        if (FD.wantsFood(p, at.day) && p.mission.rations > 0) { var cm = FD.meal(p.mission.rations, p, at.day); if (cm.ate) { p.mission.rations = cm.stock; self.log({ type: 'meal', person: p.id, ration: cm.tier, cost: cm.cost, hungerFrom: cm.from, hunger: cm.hunger, day: at.day, carried: true }); } }
        FD.hungerHourEnd(p); return;
      }
      if (!FD.wantsFood(p, at.day)) { FD.hungerHourEnd(p); return; }
      var m = FD.meal(self.food, p, at.day); FD.hungerHourEnd(p);
      if (m.ate) { self.food = m.stock; self.log({ type: 'meal', person: p.id, ration: m.tier, cost: m.cost, hungerFrom: m.from, hunger: m.hunger, day: at.day }); }
      if (m.short > 0 && p.shortDay !== at.day) { p.shortDay = at.day; self.dayShort += m.short; }
    });
  };
  World.prototype.stepHour = function () {
    var at = Clock.at(this.hour), self = this;
    this._returnMissions(); this._hungerHour(at);

    if (this.pickSeed == null || this.hour % Clock.repickHours() === 0) this.pickSeed = this.rng.seed32();
    if (!this.powerMem) this.powerMem = { lastDark: {}, reserve: {}, litRun: {} }; if (!this.powerMem.reserve) this.powerMem.reserve = {}; if (this.plantDownHours == null) this.plantDownHours = 0; if (!this.medShifts) this.medShifts = {}; if (!this.guardShifts) this.guardShifts = [false, false, false];
    this._generatorHour(at);
    var pr = PW.resolve(this.powerRooms(at.shift), Rng.make(this.pickSeed), { hour: this.hour, lastDark: this.powerMem.lastDark, reserve: this.powerMem.reserve, litRun: this.powerMem.litRun || (this.powerMem.litRun = {}), darkRun: this.powerMem.darkRun || (this.powerMem.darkRun = {}), darkDay: this.powerMem.darkDay || (this.powerMem.darkDay = { day: -1, n: {} }) });
    this.lastPower = pr; this.stats.hours++; this._coverHour(at, pr);
    if (pr.state === 'blackout') this.stats.blackoutHours++; else if (pr.state === 'overdraw') this.stats.overdrawHours++;
    this.supplyLog.push(pr.supply);

    var hy = this.roomOfType('hydroponics');
    if (hy) {
      var o = pr.rooms.filter(function (x) { return x.id === hy.id; })[0], hw = this.workersOn(hy, at.shift);
      if (!this.seedShift) this.seedShift = [0, 0, 0];

      if (o && o.powered) { this.farmShift[at.shift] += this.effectiveWorkers(hw.filter(function (p) { return !p.work.seedPlot; })) / Clock.hoursPerShift(); this.seedShift[at.shift] += this.effectiveWorkers(hw.filter(function (p) { return p.work.seedPlot; })) / Clock.hoursPerShift(); }

      this.hyDarkRun = o && o.powered ? 0 : (this.hyDarkRun || 0) + 1;
      if (this.hyDarkRun === D.v('seed.replant').rootDeathDarkHours) this.cropLost('rootDeath');
    }
    this.hour++;
    if (at.hourInShift === Clock.hoursPerShift() - 1) this._endShift(at);
    if (Clock.isDayStart(this.hour)) this._endDay(at);
  };

  World.prototype._coverHour = function (at, pr) {
    var self = this, s = at.shift, per = Clock.shiftsPerDay();
    this.rooms.forEach(function (r) {
      var o = pr.rooms.filter(function (x) { return x.id === r.id; })[0];
      if (r.type === 'medical' && o && o.powered && self.workersOn(r, s).length > 0) { var rec = self.medShifts[r.id] || (self.medShifts[r.id] = []); for (var i = 0; i < per; i++) if (rec[i] == null) rec[i] = false; rec[s] = true; }
      if (D.v('storage.guardRooms').indexOf(r.type) >= 0 && self.workersOn(r, s).length > 0) self.guardShifts[s] = true;
    });
  };
  World.prototype._endShift = function (at) {
    var s = at.shift, self = this;

    this.people.forEach(function (p) { if (p.alive) { var ev = TI.endShift(p, !!(p.work && p.work.shifts.indexOf(s) >= 0 && !p.mission)); if (ev) self.log(ev); } });

    var floors = {}, onFloor = {}; this.rooms.forEach(function (r) { floors[r.floor] = self.maintenanceOn(r.floor, s).length > 0; onFloor[r.floor] = (onFloor[r.floor] || 0) + 1; });
    this.rooms.forEach(function (r) {
      var present = self.workersOn(r, s).length + (r.extraPresent[s] || 0);

      var amount = floors[r.floor] ? D.v('grime.cleanPerMaintShift') * Math.min(1, D.proposed('placeholder.grime.cleanRoomsFull') / onFloor[r.floor]) : 0;
      GR.shiftEnd(r, present, amount);
    });
    this.logAll(BR.evaluateRiot(this.people, this.riot));
  };
  World.prototype._endDay = function () {
    var self = this, day = Clock.at(this.hour - 1).day, SR = D.v('seed.replant');
    if (!this.crop) { this.crop = { cycleDay: 0, plantedFrac: 1, hybrid: 0, cycleRaw: 0 }; this.seedPending = []; this.seedViability = SR.startViability; this.seedHybrid = 0; }

    var raw = dayHarvestHours(this.farmShift.map(function (x) { return x > 0 ? x : 0; }));
    if (raw > 0 && this.crop.gross === 0) this.replant('newCrop');
    this.topUpSeed();
    var harvest = raw * this.crop.plantedFrac; this.crop.cycleRaw += raw;
    var hb = this.holdback(harvest); this.food += hb.food;
    if (hb.seed > 0) this.seedPending.push({ ready: day + SR.cureDays, packets: hb.seed, viability: hb.viability, hybrid: 0 });
    var plotDays = (this.seedShift || [0, 0, 0]).reduce(function (a, x) { return a + (x > 0 ? x : 0); }, 0);
    if (plotDays > 0) { var PL = D.v('seed.plot'); this.seedPending.push({ ready: day + SR.cureDays, packets: PL.perFarmerDay * plotDays, viability: PL.viability, hybrid: 0 }); }
    this._seedDay(day);
    this._storeFood();
    var alive = this.people.filter(function (p) { return p.alive; });
    var short = this.dayShort; if (short > 0) this.hungryPersonDays += 1;
    var longest = 0;
    this.people.forEach(function (p) {
      if (!p.alive) return; FD.hungerEnsure(p);
      var r = FD.hungerDayEnd(p, day), fx = r.effect;
      if (!r.hungry) { self.logAll(BR.refill(p, D.v('hunger.rules').breakRefillFedDay, 'fed day')); return; }
      if (!fx) return;
      longest = Math.max(longest, fx.days);
      self.log({ type: 'starving', person: p.id, days: fx.days, deficit: fx.deficit, health: fx.health, break: fx.break, morale: fx.morale });
      self.logAll(HE.starve(p, fx.health)); self.logAll(BR.hit(p, fx.break, 'hunger')); self._hungerMorale(p, fx.morale);
    });
    if (longest > 0) this._hungerTyranny(FD.hungerTyranny(longest));
    this.people.forEach(function (p) { self.logAll(HE.dayPass(p, self.inMedicalBed(p) && self.medicalCovered(p))); });
    this.dayLog.push({ day: day, harvest: harvest, raw: raw, food: this.food, seed: this.seedStock, short: short });
    this.crop.cycleDay += 1; if (this.crop.cycleDay >= SR.cycleDays) this.replant('cycle');
    this.dayShort = 0; this.farmShift = [0, 0, 0]; this.seedShift = [0, 0, 0]; this.medShifts = {}; this.guardShifts = [false, false, false];
  };

  World.prototype.holdback = function (harvest) {
    var SR = D.v('seed.replant'), pct = (this.blightToday && !SR.blightSavesSeed) ? 0 : this.seedPct, s = harvest * pct;
    return { food: harvest - s, seed: s, viability: SR.freshViability * (1 - SR.hybridOffTypeLoss * (this.crop ? this.crop.hybrid : 0)) };
  };
  World.prototype._poolSeed = function (packets, viability, hybrid) {
    var n = this.seedStock + packets; if (!(n > 0)) { this.seedStock = 0; return; }
    this.seedViability = (this.seedStock * this.seedViability + packets * viability) / n; this.seedHybrid = (this.seedStock * (this.seedHybrid || 0) + packets * (hybrid || 0)) / n; this.seedStock = n;
  };

  World.prototype.seedStorageGood = function () { var SR = D.v('seed.replant'), st = this.rooms.filter(function (r) { return r.type === 'storage'; }); return st.length > 0 && st.every(function (r) { return (r.grime || 0) < SR.badStorageGrime; }); };

  World.prototype._seedDay = function (day) {
    var SR = D.v('seed.replant'), self = this, keep = [];
    this.seedPending.forEach(function (q) { if (q.ready <= day) self._poolSeed(q.packets, q.viability, q.hybrid); else keep.push(q); }); this.seedPending = keep;
    this.seedViability = this.seedViability * (1 - (this.seedStorageGood() ? SR.decayPerDayGood : SR.decayPerDayBad));
  };

  World.prototype.plannedCycleRaw = function () {
    var hy = this.roomOfType('hydroponics'), self = this; if (!hy) return 0; var per = Clock.shiftsPerDay(), f = [];
    for (var s = 0; s < per; s++) f.push(this.workersOn(hy, s).filter(function (p) { return !p.work.seedPlot; }).length);
    return dayHarvestHours(f) * D.v('seed.replant').cycleDays;
  };

  World.prototype.topUpSeed = function () {
    var c = this.crop; if (!c) return null; var SR = D.v('seed.replant'), planned = this.plannedCycleRaw();

    if (c.gross == null) { if (planned > 0) { c.gross = planned; this.log({ type: 'seedStartBed', gross: planned, packetsUsed: 0, seedLeft: this.seedStock }); } return null; }
    var had = c.gross; if (!(planned > had)) return null;
    var extra = planned - had, need = SR.share * extra, have = this.seedStock * this.seedViability, f = need > 0 ? Math.max(0, Math.min(1, have / need)) : 1;
    var used = need > 0 && this.seedViability > 0 ? Math.min(this.seedStock, f * need / this.seedViability) : 0;
    this.seedStock -= used; c.plantedFrac = (had * c.plantedFrac + extra * f) / planned; c.gross = planned;
    this.log({ type: 'seedTopUp', extra: extra, need: need, packetsUsed: used, plantedFrac: c.plantedFrac, seedLeft: this.seedStock }); return { extra: extra, used: used, plantedFrac: c.plantedFrac };
  };

  World.prototype.replant = function (why) {
    var SR = D.v('seed.replant'), gross = Math.max(this.crop ? this.crop.cycleRaw : 0, this.plannedCycleRaw()), need = SR.share * gross, have = this.seedStock * this.seedViability;
    var frac = need > 0 ? Math.max(0, Math.min(1, have / need)) : 1, used = need > 0 && this.seedViability > 0 ? Math.min(this.seedStock, frac * need / this.seedViability) : 0;
    this.seedStock -= used; this.crop = { cycleDay: why === 'newCrop' && this.crop ? this.crop.cycleDay : 0, plantedFrac: frac, hybrid: this.seedHybrid || 0, cycleRaw: 0, gross: gross };
    this.log({ type: 'replant', why: why, need: need, packetsUsed: used, plantedFrac: frac, seedLeft: this.seedStock }); return this.crop;
  };

  World.prototype.cropLost = function (why) { this.log({ type: 'cropLost', why: why }); this.lastCropLost = { hour: this.hour, why: why }; return this.replant(why); };

  World.prototype.eatSeed = function (n) { var take = Math.max(0, Math.min(this.seedStock, n)), got = take * D.v('seed.replant').edibleRatio; this.seedStock -= take; this.food += got; this.log({ type: 'seedEaten', packets: take, food: got }); return { ok: take > 0, packets: take, food: got }; };

  World.prototype.setSeedPlot = function (p, on) { if (!p.work || p.work.room == null) return { ok: false, why: 'not a room worker' }; var r = this.room(p.work.room); if (!r || r.type !== 'hydroponics') return { ok: false, why: 'only hydroponics workers can tend the seed plot' }; p.work.seedPlot = !!on; return { ok: true }; };

  World.prototype.foodCap = function () {
    var st = this.rooms.filter(function (r) { return r.type === 'storage'; });
    return SG.cap(st.map(function (r) { return r.tier; }));
  };
  World.prototype.seedHeld = function () { return this.seedStock + (this.seedPending || []).reduce(function (a, q) { return a + q.packets; }, 0); };
  World.prototype._cutSeed = function (n) {
    var left = n; for (var i = (this.seedPending || []).length - 1; i >= 0 && left > 0; i--) { var q = this.seedPending[i], t = Math.min(q.packets, left); q.packets -= t; left -= t; }
    this.seedPending = (this.seedPending || []).filter(function (q) { return q.packets > 0; });
    if (left > 0) this.seedStock = Math.max(0, this.seedStock - left);
  };
  World.prototype._scaleSeed = function (k) { this.seedStock *= k; (this.seedPending || []).forEach(function (q) { q.packets *= k; }); };

  World.prototype.seedCrowdsFood = function () {
    if (!D.v('storage.countsSeed')) return false; var cap = this.foodCap(), held = this.seedHeld(); if (!(held > 0)) return false;
    return (this.food <= cap && this.food + held > cap) || (this.seedCrowdHour != null && this.hour - this.seedCrowdHour <= Clock.hoursPerDay());
  };
  World.prototype._storeFood = function () {
    var cap = this.foodCap(), held = D.v('storage.countsSeed') ? this.seedHeld() : 0, c = SG.applyCap(this.food, held, cap);
    if (c.lost > 0 && held > 0) this.seedCrowdHour = this.hour;
    if (c.lost > 0) { var seedCut = held - c.seed; this.log({ type: 'foodOverCap', lost: c.lost, food: this.food - c.food, seed: seedCut, cap: cap }); this.food = c.food; if (seedCut > 0) this._cutSeed(seedCut); }
    if (D.v('storage.lossRule') !== 'allStockAnyUnguardedShift') throw new Error('storage.lossRule: only all stock on any unguarded day is built');
    var g = this.guardShifts || [false, false, false];
    if (g.some(function (x) { return !x; })) {
      var k = D.v('storage.lossNoGuardPerDay'), lf = this.food * k, ls = this.seedHeld() * k, lm = typeof this.materials === 'number' ? this.materials * k : 0;
      this.food -= lf; this._scaleSeed(1 - k); if (lm > 0) this.materials -= lm;
      if (lf > 0 || ls > 0 || lm > 0) this.log({ type: 'foodLost', amount: lf, seed: ls, materials: lm, unguardedShifts: g.filter(function (x) { return !x; }).length });
    }
  };
  World.prototype._hungerMorale = function () {};
  World.prototype._hungerTyranny = function () {};

  World.prototype.medicalBeds = function (room) { if (D.v('medical.bedsEqualPatients') !== true) throw new Error('medical.bedsEqualPatients: only beds = patients is built'); if (D.v('medical.bedsScalePerShift') !== false) throw new Error('medical.bedsScalePerShift: only a flat bed count (5, +5 per upgrade) is built'); return D.v('medical.patientsPerDoctor') + D.v('medical.bedsPerUpgrade') * ((room.tier || 1) - 1); };

  World.prototype.medicalCovered = function (p) {
    if (D.v('medical.healNeeds') !== 'doctorOnShiftAndPower') throw new Error('medical.healNeeds: only a doctor on shift and power is built');
    var r = p.bed == null ? null : this.room(p.bed); if (!r) return false;

    var rec = this.medShifts && this.medShifts[r.id]; return !!(rec && rec.some(function (x) { return x === true; }));
  };
  World.prototype.inMedicalBed = function (p) { var r = p.bed == null ? null : this.room(p.bed); return !!(r && r.type === 'medical' && p.alive !== false); };
  World.prototype.admit = function (p, room) {
    if (!room || room.type !== 'medical') return { ok: false, why: 'not a medical room' }; if (p.alive === false) return { ok: false, why: 'dead' };
    if (p.bed === room.id) return { ok: true, already: true };
    var used = this.people.filter(function (q) { return q.bed === room.id && q.alive !== false; }).length; if (used >= this.medicalBeds(room)) return { ok: false, why: 'no free bed' };
    p.bed = room.id; this.log({ type: 'admitted', person: p.id, room: room.id }); return { ok: true };
  };
  World.prototype.discharge = function (p) { if (D.v('medical.stayUntilDischarged') !== true) throw new Error('medical.stayUntilDischarged: only stay until discharged is built'); if (p.bed == null) return { ok: false, why: 'not in a bed' }; p.bed = null; this.log({ type: 'discharged', person: p.id }); return { ok: true }; };
  World.prototype.runHours = function (n) { for (var i = 0; i < n; i++) this.stepHour(); };
  World.prototype.snapshot = function () {
    return { seed: this.seed, hour: this.hour, food: this.food, seedStock: this.seedStock, hungry: this.hungryPersonDays, riot: this.riot.riot, stats: this.stats,
      rooms: this.rooms.map(function (r) { return [r.id, r.type, r.floor, r.tier, r.grime, r.manualOff]; }),
      people: this.people.map(function (p) { return [p.id, p.trait, p.alive, p.tired, p.passedOut ? p.passedOut.restLeft : 0, p.breakScore, p.health, p.weapons.length, p.work ? [p.work.room, p.work.floor, p.work.shifts] : null, p.mission ? p.mission.until : null, p.bed == null ? null : p.bed]; }),
      events: this.events.length };
  };
  return { World: World, STARTER: STARTER, dayHarvestHours: dayHarvestHours };
});

