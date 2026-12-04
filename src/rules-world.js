(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js'), require('./rules-clock.js'), require('./rules-staffing.js'), require('./rules-power.js'), require('./rules-break.js'), require('./rules-tired.js'), require('./rules-grime.js'), require('./rules-food.js'), require('./rules-health.js'), require('./rules-mission.js'));
  else root.DWWorld = factory(root.DWData, root.DWRng, root.DWClock, root.DWStaffing, root.DWPower, root.DWBreak, root.DWTired, root.DWGrime, root.DWFood, root.DWHealth, root.DWMission);
})(typeof self !== 'undefined' ? self : this, function (D, Rng, Clock, ST, PW, BR, TI, GR, FD, HE, MI) {
  'use strict';
  var TRAITS = function () { return Object.keys(D.v('break.startByTrait')); };
  var STARTER = ['command center', 'medical', 'power plant', 'hydroponics', 'barracks'];
  function World(opts) {
    opts = opts || {};
    this.seed = opts.seed || 1; this.rng = Rng.make(this.seed); this.hour = 0; this.events = [];
    this.rooms = []; this.people = []; this.nextId = 1;
    var self = this;
    (opts.rooms || STARTER).forEach(function (t) { self.addRoom(t, 0); });
    var n = opts.people == null ? D.v('start.people') : opts.people, tr = TRAITS();
    for (var i = 0; i < n; i++) this.addPerson(tr[this.rng.int(tr.length)]);
    this.food = FD.startStock(); this.seedStock = 0; this.seedPct = D.v('seed.default'); this.hungryPersonDays = 0;
    this.riot = { riot: false, notedUnderFive: {} };
    this.stats = { blackoutHours: 0, overdrawHours: 0, hours: 0 };
    this.lastPower = null; this.supplyLog = []; this.farmShift = [0, 0, 0]; this.dayLog = [];
  }
  World.prototype.addRoom = function (type, floor, tier) {
    var r = { id: this.nextId++, type: type, floor: floor || 0, tier: tier || 1, slotUpgrades: 0, grime: 0, manualOff: false, extraPresent: [0, 0, 0], trainees: 0, occupants: 0, items: {} };
    this.rooms.push(r); return r;
  };
  World.prototype.addPerson = function (trait) {
    var p = { id: this.nextId++, trait: trait, alive: true, weapons: [], tired: 0, passedOut: null, ration: 'full', work: null, role: 'civilian', combat: null, sprites: { side: 'r8' } };
    BR.init(p); HE.init(p); this.people.push(p); return p;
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
    return this.people.filter(function (p) { return p.alive && !p.mission && !p.passedOut && p.work && p.work.room === r.id && p.work.shifts.indexOf(s) >= 0; }).slice(0, cap);
  };
  World.prototype.maintenanceOn = function (floor, s) {
    var cap = ST.maintenancePerFloorShift();
    return this.people.filter(function (p) { return p.alive && !p.passedOut && p.role === 'maintenance' && p.work && p.work.floor === floor && p.work.shifts.indexOf(s) >= 0; }).slice(0, cap);
  };

  World.prototype.plantWorkersNow = function () { var s = Clock.at(this.hour).shift, self = this; return this.rooms.filter(function (r) { return r.type === 'power plant'; }).reduce(function (a, r) { return a + self.workersOn(r, s).length; }, 0); };
  World.prototype.missionGateOpen = function () { return MI.gateOpen(this.plantWorkersNow()); };
  World.prototype.sendOnMission = function (people, hours) {
    if (!this.missionGateOpen()) { this.log({ type: 'missionRefused', reason: 'plant offline on this shift' }); return false; }
    var until = this.hour + hours; people.forEach(function (p) { p.mission = { until: until }; }); this.log({ type: 'missionSent', people: people.map(function (p) { return p.id; }), until: until }); return true;
  };
  World.prototype._returnMissions = function () { var self = this; this.people.forEach(function (p) { if (p.mission && self.hour >= p.mission.until) { p.mission = null; self.log({ type: 'missionReturned', person: p.id }); } }); };
  World.prototype.powerRooms = function (s) {
    var self = this;
    return this.rooms.map(function (r) { return { id: r.id, type: r.type, tier: r.tier, slotUpgrades: r.slotUpgrades, workers: self.workersOn(r, s).length, trainees: r.trainees, occupants: r.occupants, items: r.items, manualOff: r.manualOff }; });
  };

  World.prototype.stepHour = function () {
    var at = Clock.at(this.hour), self = this;
    this._returnMissions();
    if (this.pickSeed == null || this.hour % Clock.repickHours() === 0) this.pickSeed = this.rng.seed32();
    var pr = PW.resolve(this.powerRooms(at.shift), Rng.make(this.pickSeed));
    this.lastPower = pr; this.stats.hours++;
    if (pr.state === 'blackout') this.stats.blackoutHours++; else if (pr.state === 'overdraw') this.stats.overdrawHours++;
    this.supplyLog.push(pr.supply);

    var hy = this.roomOfType('hydroponics');
    if (hy) { var o = pr.rooms.filter(function (x) { return x.id === hy.id; })[0]; if (o && o.powered) this.farmShift[at.shift] += this.workersOn(hy, at.shift).length / Clock.hoursPerShift(); }
    this.hour++;
    if (at.hourInShift === Clock.hoursPerShift() - 1) this._endShift(at);
    if (Clock.isDayStart(this.hour)) this._endDay(at);
  };
  World.prototype._endShift = function (at) {
    var s = at.shift, self = this;

    this.people.forEach(function (p) { if (p.alive) { var ev = TI.endShift(p, !!(p.work && p.work.shifts.indexOf(s) >= 0 && !p.mission)); if (ev) self.log(ev); } });

    var floors = {}; this.rooms.forEach(function (r) { floors[r.floor] = self.maintenanceOn(r.floor, s).length > 0; });
    this.rooms.forEach(function (r) {
      var present = self.workersOn(r, s).length + (r.extraPresent[s] || 0);
      GR.shiftEnd(r, present, floors[r.floor]);
    });
    this.logAll(BR.evaluateRiot(this.people, this.riot));
  };
  World.prototype._endDay = function () {
    var self = this, harvest = FD.dayHarvest(this.farmShift.map(function (x) { return x > 0 ? x : 0; }));
    var sp = FD.splitSeed(harvest, this.seedPct); this.food += sp.food; this.seedStock += sp.seed;
    var alive = this.people.filter(function (p) { return p.alive; });
    var e = FD.eat(this.food, alive); this.food = e.stock; if (e.short > 0) this.hungryPersonDays += 1;
    this.people.forEach(function (p) { self.logAll(HE.dayPass(p, self.inMedicalBed(p) && self.medicalCovered(p))); });
    this.dayLog.push({ day: Clock.at(this.hour - 1).day, harvest: harvest, food: this.food, short: e.short });
    this.farmShift = [0, 0, 0];
  };

  World.prototype.medicalBeds = function (room) { if (D.v('medical.bedsEqualPatients') !== true) throw new Error('medical.bedsEqualPatients: only beds = patients is built'); if (D.v('medical.bedsScalePerShift') !== false) throw new Error('medical.bedsScalePerShift: only a flat bed count (5, +5 per upgrade) is built'); return D.v('medical.patientsPerDoctor') + D.v('medical.bedsPerUpgrade') * ((room.tier || 1) - 1); };

  World.prototype.medicalCovered = function (p) {
    if (D.v('medical.healNeeds') !== 'doctorOnShiftAndPower') throw new Error('medical.healNeeds: only a doctor on shift and power is built');
    var r = p.bed == null ? null : this.room(p.bed); if (!r) return false;
    var s = Clock.at(this.hour - 1).shift, o = this.lastPower ? this.lastPower.rooms.filter(function (x) { return x.id === r.id; })[0] : null;
    return this.workersOn(r, s).length > 0 && !!(o && o.powered);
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
  return { World: World, STARTER: STARTER };
});

