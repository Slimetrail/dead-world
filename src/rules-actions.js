(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js'), require('./rules-clock.js'), require('./rules-world.js'), require('./rules-tribunal.js'), require('./rules-morale.js'), require('./rules-rooms.js'), require('./rules-research.js'), require('./rules-exile.js'), require('./rules-gear.js'), require('./rules-names.js'), require('./rules-food.js'), require('./rules-mission.js'), require('./rules-staffing.js'), require('./rules-health.js'));
  else root.DWActions = factory(root.DWData, root.DWRng, root.DWClock, root.DWWorld, root.DWTribunal, root.DWMorale, root.DWRooms, root.DWResearch, root.DWExile, root.DWGear, root.DWNames, root.DWFood, root.DWMission, root.DWStaffing, root.DWHealth);
})(typeof self !== 'undefined' ? self : this, function (D, Rng, Clock, WR, TR, MO, RM, RS, EX, GE, NM, FD, MI, ST, HE) {
  'use strict';
  var W = WR.World;
  var SAVE_KEY = 'deadworld.save2';
  function World2(opts) {
    W.call(this, opts);
    var self = this, names = NM.generate(this.people.length, this.seed);
    this.people.forEach(function (p, i) { p.name = names[i]; p.morale = 0; p.xp = 0; p.stacks = []; p.accused = false; p.moraleCap = MO.capFor(p.trait); p.capBelow = false; p.moraleState = null; });
    this.kit = GE.kit(); this.materials = 0; this.builds = []; this.cleanups = [];
    for (var i = 0; i < D.v('cleanup.starterRooms'); i++) this.cleanups.push({ state: 'idle', doneAt: null });
    this.research = RS.init(); this.firstSabotage = false; this.firstCapture = false;
    this.tyranny = MO.tyrannyInit(); this.moraleBase = 0; this.tribunalCount = 0; this.exileState = EX.init(this.seed); this.missions = []; this.missionCount = 0; this.offers = null;
    this.rooms.forEach(function (r) { r.door = null; });
    this.missionOffers();
  }
  World2.prototype = Object.create(W.prototype); World2.prototype.constructor = World2;
  World2.prototype.addPerson = function (trait) {
    var p = W.prototype.addPerson.call(this, trait);
    if (this.kit) { p.name = NM.generate(1, this.seed + p.id, this.people.map(function (q) { return q.name; }).filter(Boolean))[0]; p.morale = 0; p.xp = 0; p.stacks = []; p.accused = false; p.moraleCap = MO.capFor(p.trait); p.capBelow = false; p.moraleState = null; }
    return p;
  };

  World2.prototype._hungerMorale = function (p, n) { p.morale -= n; };
  World2.prototype._hungerTyranny = function (steps) { if (steps > 0) { MO.tyrannyMove(this.tyranny, 'hunger', steps); this.log({ type: 'hungerTyranny', steps: steps }); } };
  World2.prototype.person = function (id) { for (var i = 0; i < this.people.length; i++) if (this.people[i].id === id) return this.people[i]; throw new Error('no person ' + id); };
  World2.prototype.hasBuilt = function (type) { return this.rooms.some(function (r) { return r.type === type; }); };

  World2.prototype.powerRooms = function (s) {
    var rooms = W.prototype.powerRooms.call(this, s);
    this.rooms.forEach(function (r) { if (r.door) rooms.push({ id: 'door:' + r.id, type: 'security door', tier: 1, workers: 0, trainees: 0, occupants: 0, items: {}, manualOff: false }); });
    return rooms;
  };
  World2.prototype.stepHour = function () {
    var self = this, at = Clock.at(this.hour);
    W.prototype.stepHour.call(this); this._buildProgress(at.shift); this._sabotageCheck();

    this.rooms.forEach(function (r) { if (r.door) { var o = self.lastPower.rooms.filter(function (x) { return x.id === 'door:' + r.id; })[0]; r.door.open = !!(o && !o.powered); } });
    this._finishBuilds();
    this.cleanups.forEach(function (c) { if (c.state === 'working' && self.hour >= c.doneAt) { c.state = 'done'; self.materials += D.v('cleanup.yieldPerRoom'); self.log({ type: 'cleanupDone', materials: D.v('cleanup.yieldPerRoom') }); } });
    var done = RS.tick(this.research, function (p) { return self._staffFor(p, at.shift); });
    done.forEach(function (k) { self.log({ type: 'researchDone', kind: k }); });
    this.missionOffers();
  };

  World2.prototype._endShift = function (at) {
    W.prototype._endShift.call(this, at); var self = this;
    this.people.forEach(function (p) { if (p.alive) { var ev = MO.capStep(p); if (ev) self.log(ev); } });
  };
  World2.prototype._staffFor = function (p, shift) {
    var self = this;
    if (p.lab === 'engineering') { var e = this.roomOfType('engineering'); return { engineers: e ? this.workersOn(e, shift).length : 0 }; }
    var b = this.roomOfType('biochemistry'); return { staffed: b ? this.workersOn(b, shift).length : 0, slots: b ? ST.slots('biochemistry', b.slotUpgrades) : 0 };
  };

  World2.prototype.canBuild = function (type) {
    if (!RM.knowsBuild(type) || type === 'starter') return { ok: false, why: 'no build row for ' + type };
    if (type === 'biochemistry' && !this.research.done.biochemistry) return { ok: false, why: 'Biochemistry must be researched first (after the first captured zombie)' };
    if (type === 'prison' && !this.research.done.prison) return { ok: false, why: 'Prison must be researched first (after the first sabotage)' };
    if (this.hasBuilds(type)) return { ok: false, why: 'already being built' };
    if (type === 'engineering' && this.hasBuilt(type)) return { ok: false, why: 'already built' };
    return { ok: true };
  };
  World2.prototype.hasBuilds = function (type) { return this.builds.some(function (b) { return b.kind === 'room' && b.type === type; }); };
  World2.prototype._pay = function (cost) { if (this.materials < cost) return false; this.materials -= cost; return true; };
  World2.prototype.build = function (type, floor) {
    var c = this.canBuild(type); if (!c.ok) return c;
    var cost = RM.baseCost(type); if (!this._pay(cost)) return { ok: false, why: 'not enough materials' };
    var b = { kind: 'room', type: type, floor: floor || 0, doneAt: this.hour + RM.buildHours(), workLeft: D.proposed('placeholder.build.workerHours') };
    if (type === 'storage') { var SB = D.v('build.storage'); b.workFrom = this.hour + SB.digHours; b.doneAt = b.workFrom + SB.days * Clock.hoursPerDay(); b.workLeft = SB.workerHoursPerDay * SB.days; }
    this.builds.push(b);
 this.log({ type: 'buildStarted', room: type, cost: cost, doneAt: b.doneAt }); return { ok: true, build: b };
  };

  World2.prototype.population = function () { return this.people.filter(function (p) { return p.alive; }).length; };
  World2.prototype.upgradeOffer = function (room) { var nt = room.tier + 1; if (nt > RM.maxTier(room.type)) return null; return { tier: nt, cost: RM.upgradeCost(room.type, nt) }; };
  World2.prototype.upgradeUnlocked = function () { return this.population() >= D.v(D.v('upgrade.needPeople')) && !!this.research.done.roomUpgrade; };
  World2.prototype.upgrade = function (room) {
    if (!this.upgradeUnlocked()) return { ok: false, why: this.population() < D.v(D.v('upgrade.needPeople')) ? 'needs ' + D.v(D.v('upgrade.needPeople')) + ' people' : 'needs the Room upgrades research' };
    if (this.builds.some(function (b) { return b.room === room.id; })) return { ok: false, why: 'already being built' };
    var nt = room.tier + 1; if (nt > RM.maxTier(room.type)) return { ok: false, why: 'no higher tier' };
    var cost = RM.upgradeCost(room.type, nt); if (!this._pay(cost)) return { ok: false, why: 'not enough materials' };
    var b = { kind: 'upgrade', room: room.id, tier: nt, doneAt: this.hour + RM.buildHours(), workLeft: D.proposed('placeholder.build.workerHours') }; this.builds.push(b); this.log({ type: 'upgradeStarted', room: room.id, tier: nt, cost: cost }); return { ok: true, build: b };
  };
  World2.prototype.destroyRoom = function (room) {
    var self = this, cost = RM.refund(RM.knowsBuild(room.type) ? RM.baseCost(room.type) : 0);
    this.people.forEach(function (p) { if (p.work && p.work.room === room.id) self.unassign(p); });
    this.rooms.splice(this.rooms.indexOf(room), 1); this.materials += cost; this.log({ type: 'destroyed', room: room.id, refund: cost, refundPercentOpen: true }); return { ok: true, refund: cost };
  };

  World2.prototype.canDoor = function (room) {
    if (!RM.doorOk(room.type)) return { ok: false, why: 'not a military room' };
    if (room.door) return { ok: false, why: 'already has a door' };
    if (!this.hasBuilt('biochemistry')) return { ok: false, why: 'Biochemistry is not built' };
    if (!this.research.done.securityDoor) return { ok: false, why: 'door not researched' };
    if (this.builds.some(function (b) { return b.kind === 'door' && b.room === room.id; })) return { ok: false, why: 'already being built' };
    return { ok: true };
  };
  World2.prototype.researchDoor = function () {
    if (!this.hasBuilt('biochemistry')) return { ok: false, why: 'Biochemistry is not built' };
    return RS.start(this.research, 'securityDoor', { lab: D.v('research.lab').securityDoor });
  };
  World2.prototype.buildDoor = function (room) {
    var c = this.canDoor(room); if (!c.ok) return c;
    var cost = RM.doorCost(room.type); if (!this._pay(cost)) return { ok: false, why: 'not enough materials' };
    var b = { kind: 'door', room: room.id, doneAt: this.hour + RM.doorBuildHours() }; this.builds.push(b); this.log({ type: 'doorStarted', room: room.id, cost: cost }); return { ok: true, build: b };
  };

  World2.prototype.builderCount = function (shift) { return this.buildersOn(shift).length; };

  World2.prototype.buildersOn = function (shift) {
    var e = this.roomOfType('engineering'), eng = e ? this.workersOn(e, shift) : [];
    return eng.concat(this.people.filter(function (p) { return p.alive && !p.mission && !p.passedOut && !p.imprisoned && p.work && p.work.build === true && p.work.shifts.indexOf(shift) >= 0; }));
  };
  World2.prototype.assignBuilder = function (p, shifts) { var per = Clock.shiftsPerDay(); if (!p || p.alive === false || p.mission || !Array.isArray(shifts) || !shifts.length || !shifts.every(function (x) { return Number.isInteger(x) && x >= 0 && x < per; })) return { ok: false, why: 'cannot build' }; p.work = { room: null, floor: null, build: true, shifts: shifts.slice() }; p.role = 'builder'; return { ok: true }; };

  World2.prototype.startBuilder = function (p, shift) {
    var per = Clock.shiftsPerDay(); if (!p || p.alive === false || p.mission || p.imprisoned || !Number.isInteger(shift) || shift < 0 || shift >= per || (p.work && p.work.build)) return { ok: false, why: 'cannot build' };
    var self = this, old = p.work && p.work.room != null ? p.work : null;
    if (old) { var rm = this.room(old.room); if (!this.openSlots) this.openSlots = []; old.shifts.forEach(function (sh) { self.openSlots.push({ room: old.room, shift: sh, pid: p.id, before: self.workersOn(rm || { id: old.room }, sh).length }); }); }
    p.work = { room: null, floor: null, build: true, auto: true, shifts: [shift] }; p.role = 'builder'; this.log({ type: 'builderStarted', pid: p.id, shift: shift, from: old ? old.room : null });
    return { ok: true, vacated: old ? old.room : null };
  };

  World2.prototype.openSlotAt = function (roomId, shift) {
    var self = this, rm = this.room(roomId), hit = null; if (!rm || !this.openSlots) return null;
    this.openSlots.forEach(function (o) { if (o.room === roomId && o.shift === shift && !hit && self.workersOn(rm, shift).length < o.before) hit = o; });
    return hit;
  };

  World2.prototype.buildSpeed = function () {
    var e = this.roomOfType('engineering'); if (!e || !this.lastPower) return 1;
    var o = this.lastPower.rooms.filter(function (x) { return x.id === e.id; })[0]; return o && !o.powered ? D.v('build.darkEngineering').speed : 1;
  };
  World2.prototype._buildProgress = function (shift) {
    var n = this.builderCount(shift), sp = this.buildSpeed(), h = this.hour;
    this.builds.forEach(function (b) { if (typeof b.workLeft === 'number' && b.workLeft > 0 && n > 0 && !(b.workFrom >= h)) { b.workLeft -= sp; n--; } });
  };
  World2.prototype._finishBuilds = function () {
    var self = this, keep = [];
    this.builds.forEach(function (b) {
      if (typeof b.workLeft === 'number' ? (b.workLeft > 0 || self.hour < b.doneAt) : self.hour < b.doneAt) { keep.push(b); return; }
      if (b.kind === 'room') { var r = self.addRoom(b.type, b.floor); r.door = null; self.log({ type: 'built', room: r.id, roomType: b.type }); }
      else if (b.kind === 'upgrade') { var u = self.room(b.room); if (u) { u.tier = b.tier; self.log({ type: 'upgraded', room: u.id, tier: b.tier }); } }
      else if (b.kind === 'door') { var d = self.room(b.room); if (d) { d.door = { open: false }; self.log({ type: 'doorBuilt', room: d.id }); } }
    });
    var finished = this.builds.length > keep.length; this.builds = keep;
    if (finished && !keep.length) this.people.forEach(function (p) { if (p.alive && p.work && p.work.build && p.work.auto) { p.work = null; p.role = 'civilian'; self.log({ type: 'builderFree', pid: p.id }); } });
  };
  World2.prototype.startCleanup = function (i) {
    var c = this.cleanups[i]; if (!c || c.state !== 'idle') return { ok: false, why: 'nothing to clean' };
    c.state = 'working'; c.doneAt = this.hour + RM.cleanupHours(); return { ok: true };
  };

  World2.prototype.startResearch = function (kind, opts) {
    opts = opts || {};
    if (kind === 'biochemistry' && !this.firstCapture) return { ok: false, why: 'no zombie has been captured yet' };
    if ((kind === 'tribunal' || kind === 'prison') && !this.firstSabotage) return { ok: false, why: 'no sabotage yet' };
    if (kind === 'dormitory' && this.people.filter(function (p) { return p.alive; }).length < D.v('pop.dormResearch')) return { ok: false, why: 'population is too small' };
    if (kind === 'securityDoor') return this.researchDoor();
    if (kind === 'roomUpgrade') {
      var rc = D.proposed('upgrade.research');
      if (this.population() < D.v(D.v('upgrade.needPeople'))) return { ok: false, why: 'needs ' + D.v(D.v('upgrade.needPeople')) + ' people' };
      if (!this.roomOfType('engineering')) return { ok: false, why: 'build Engineering first' };
      if (this.materials < rc.materials) return { ok: false, why: 'not enough materials' };
      var rr = RS.start(this.research, kind, { lab: D.v('research.lab').securityDoor }); if (!rr.ok) return rr;
      this.materials -= rc.materials; this.log({ type: 'researchStarted', kind: kind, cost: rc.materials }); return rr;
    }
    return RS.start(this.research, kind, { hours: opts.hours, lab: kind === 'biochemistry' ? D.v('research.lab').biochemistry : opts.lab });
  };
  World2.prototype.reportCapture = function () { if (!this.firstCapture) { this.firstCapture = true; this.log({ type: 'firstCapture' }); } };

  World2.prototype._sabotageCheck = function () {
    if (this.firstSabotage) return; var tab = D.proposed('break.failByTrait');
    for (var i = 0; i < this.people.length; i++) { var p = this.people[i]; if (!p.alive || !p.softFail) continue; var row = tab[p.trait], lvl = p.hardFail ? 'hard' : 'soft'; if (row && row[lvl] === 'sabotage') { this.reportSabotage(p); return; } }
  };
  World2.prototype.reportSabotage = function (p) { if (!this.firstSabotage) { this.firstSabotage = true; this.log({ type: 'firstSabotage', person: p && p.id }); } };

  World2.prototype.holdTribunal = function (accusedId, verdict, opts) {
    opts = opts || {}; var p = this.person(accusedId), researched = !!this.research.done.tribunal;
    var judges = null; if (researched && !opts.skipJudges) { judges = TR.pickJudges(this.people, accusedId, this.seed + D.v('engine.salt.tribunal') + this.tribunalCount); if (!judges) return { ok: false, why: 'not enough people to be judges' }; }
    var res = TR.decide({ researched: researched, accusedId: accusedId, verdict: verdict, judgeVotes: opts.judgeVotes, skipJudges: !!opts.skipJudges });
    this.tribunalCount++; res.judges = judges;
    this.moraleBase += res.moraleDelta; this.people.forEach(function (q) { if (q.alive) q.morale += res.moraleDelta; });
    if (res.tyrannySteps) MO.tyrannyMove(this.tyranny, 'judgeOverruled', res.overruled);
    this.log(TR.effect(p, verdict)); this._applyVerdict(p, verdict); this.log({ type: 'tribunal', person: accusedId, verdict: verdict, moraleDelta: res.moraleDelta, overruled: res.overruled, judges: judges });
    return { ok: true, result: res };
  };

  World2.prototype._applyVerdict = function (p, verdict) {
    if (!p || p.alive === false) return;
    if (verdict === 'kill') { p.alive = false; p.killedByTribunal = true; this.unassign(p); this.log({ type: 'death', person: p.id, cause: 'tribunal' }); }
    else if (verdict === 'exile') { this.unassign(p); this.exilePerson(p, false); }
    else if (verdict === 'imprisoned') { this.unassign(p); p.imprisoned = true; p.accused = false; }

    var vc = D.v('tribunal.verdictCost'), ty = vc.tyranny[verdict] || 0, bm = vc.baseMorale[verdict] || 0;
    if (ty) { this.tyranny.steps += ty; this.tyranny.log.push({ mover: 'verdict:' + verdict, amount: ty }); }
    if (bm) { this.moraleBase += bm; this.people.forEach(function (q) { if (q.alive) q.morale += bm; }); }
    if (ty || bm) this.log({ type: 'verdictCost', verdict: verdict, tyranny: ty, baseMorale: bm });
  };

  World2.prototype.prisonerToZombie = function (p) {
    var c = D.v('prisoner.toZombieCost'); this.moraleBase += c.baseMorale; this.people.forEach(function (q) { if (q.alive) q.morale += c.baseMorale; });
    MO.tyrannyMove(this.tyranny, 'prisonerToZombie', 1); this.log({ type: 'testZombie', person: p.id, baseMorale: c.baseMorale }); return { ok: true, baseMorale: c.baseMorale, tyrannyStep: c.tyrannyStep };
  };

  World2.prototype.exilePerson = function (p, self) { var ev = EX.exile(this.exileState, p.id, self); p.alive = false; p.exiled = true; this.log(ev); return ev; };
  World2.prototype.advanceReal = function (ms, appOpen) { var self = this; EX.pass(this.exileState, ms, appOpen).forEach(function (e) { self.log(e); }); };

  World2.prototype.zombieWave = function () { var ids = EX.onWave(this.exileState); this.log({ type: 'wave' }); return ids; };

  World2.prototype.makeSoldier = function (p) { p.role = p.role === 'maintenance' ? p.role : 'soldier'; p.soldier = true; return p; };
  World2.prototype.equip = function (p, kind) {
    if (p.weapons.length >= 1) return { ok: false, why: 'weapon slot is full' };
    if (!p.soldier && !GE.civilianMay(kind)) return { ok: false, why: 'civilians do not carry ' + kind };
    if (!GE.takeFromKit(this.kit, kind)) return { ok: false, why: 'none left in the kit' };
    p.weapons.push(kind); return { ok: true };
  };
  World2.prototype.unequip = function (p) { var k = p.weapons.pop(); if (k) this.kit[k] = (this.kit[k] || 0) + 1; return k || null; };

  World2.prototype.rename = function (p, text) {
    var others = this.people.filter(function (q) { return q !== p; }).map(function (q) { return q.name; }), r = NM.rename(text, others);
    if (r.ok) { p.name = r.name; this.log({ type: 'renamed', person: p.id, name: r.name }); } return r;
  };

  World2.prototype.rankOf = function (p) { return GE.rankForXp(p.xp); };
  World2.prototype.sendTeam = function (people, distance, difficulty) {
    if (!GE.teamSizeOk(people.length)) return { ok: false, why: 'team size' };
    if (people.some(function (p) { return !p.alive || p.mission; })) return { ok: false, why: 'someone is not available' };
    var hours = GE.missionHours(distance), warning = this.missionPowerWarning(people, hours);
    if (!this.sendOnMission(people, hours)) return { ok: false, why: 'plant offline on this shift' };
    this.missions.push({ id: ++this.missionCount, people: people.map(function (p) { return p.id; }), until: this.hour + hours, difficulty: difficulty, resolved: false });
    return { ok: true, until: this.hour + hours, warning: warning };
  };

  World2.prototype.missionWarning = function (people, type) {
    if (MI.types().indexOf(type) < 0 || !people.length) return null;
    return this.missionPowerWarning(people, GE.missionHours(MI.distanceFor(this.missionOffers().byType[type])));
  };

  World2.prototype.dayNow = function () { return Math.floor(this.hour / Clock.hoursPerDay()); };
  World2.prototype.missionOffers = function () {
    var day = this.dayNow();
    if (!this.offers || this.offers.day !== day) { var pop = this.population(); this.offers = { day: day, pop: pop, byType: MI.rollOffers(this.seed, day, pop) }; }
    return this.offers;
  };
  World2.prototype.sendMission = function (people, type) {
    if (MI.types().indexOf(type) < 0) return { ok: false, why: 'no such mission type' };
    var o = this.missionOffers(), diff = o.byType[type], r = this.sendTeam(people, MI.distanceFor(diff), diff); if (!r.ok) return r;
    var m = this.missions[this.missions.length - 1]; m.type = type; m.day = o.day; return { ok: true, until: r.until, type: type, difficulty: diff, distance: MI.distanceFor(diff), warning: r.warning };
  };
  World2.prototype._payMission = function (m) {
    var rw = MI.reward(m.type, m.difficulty), self = this; m.reward = rw;
    if (m.type === 'resource') this.materials += rw.amount;
    else if (m.type === 'food') {
      this.food += rw.amount;

      var F = D.v('seed.finds'), fr = Rng.make(this.seed + D.v('engine.salt.seedFind') + m.id);
      if (fr.next() < F.chance[m.difficulty]) { var fv = F.viability[0] + fr.next() * (F.viability[1] - F.viability[0]), fp = F.packets[m.difficulty]; this._poolSeed(fp, fv, F.hybridShare); m.seedFound = fp; this.log({ type: 'seedFound', mission: m.id, packets: fp, viability: fv }); }
    }
    else { var rng = Rng.make(this.seed + D.v('engine.salt.missions') + m.id), traits = Object.keys(D.v('break.startByTrait')); m.rescued = []; for (var i = 0; i < rw.amount; i++) { var np = self.addPerson(traits[rng.int(traits.length)]); np.rescued = true; m.rescued.push(np.id); } }
    this.log({ type: 'missionReward', mission: m.id, kind: rw.kind, amount: rw.amount });
  };
  World2.prototype._returnMissions = function () {
    var self = this; W.prototype._returnMissions.call(this);
    this.missions.forEach(function (m) {
      if (m.resolved || self.hour < m.until) return; m.resolved = true;

      var all = m.people.map(function (id) { return self.person(id); }), team = all.filter(function (p) { return p.alive !== false; }), ranks = team.map(function (p) { return self.rankOf(p); });
      if (!team.length) { m.result = { chance: 0, roll: null, success: false, hurt: null }; self.log({ type: 'missionResult', mission: m.id, chance: 0, success: false, hurt: null, noSurvivors: true }); return; }

      var r = GE.resolve(ranks, m.difficulty, Rng.make(self.seed + D.v('engine.salt.missionResolve') + m.id), GE.teamGearMult(team.map(function (p) { return p.gearTier || 1; })));
      m.result = r; self.log({ type: 'missionResult', mission: m.id, chance: r.chance, success: r.success, hurt: r.hurt == null ? null : team[r.hurt].id });
      self._missionAftermath(m, team, r);
      if (m.type && r.success) self._payMission(m);
    });
  };

  World2.prototype._missionAftermath = function (m, team, r) {
    var self = this, xp = D.proposed('placeholder.mission.xp')[m.difficulty], share = r.success ? 1 : D.proposed('placeholder.mission.xpFailShare');
    if (xp != null) team.forEach(function (p) { if (!p.alive) return; var a = xp * share; p.xp = (p.xp || 0) + a; self.log({ type: 'xp', person: p.id, amount: a, mission: m.id }); });
    if (!r.success && r.hurt != null) { var h = team[r.hurt], kind = D.proposed('placeholder.mission.wound')[m.difficulty]; if (h && h.alive && kind) { self.log({ type: 'missionWound', person: h.id, wound: kind, mission: m.id }); self.logAll(HE.wound(h, kind)); }

      var HL = D.v('mission.hardFailLoss'); if (h && h.alive && m.difficulty === HL.difficulty && Rng.make(self.seed + D.v('engine.salt.missionLoss') + m.id).next() < HL.chance) { h.alive = false; self.unassign(h); self.log({ type: 'death', person: h.id, cause: 'missionLost', mission: m.id }); } }
  };

  World2.prototype.atBase = function () { var W8 = D.v('win.atBase'); return this.people.filter(function (p) { return p.alive && !p.exiled && !p.mission && (W8.refugeesCount || !p.rescued); }).length; };
  World2.prototype.winCheck = function () { var W8 = D.v('win.atBase'), day = Clock.at(this.hour).day + 1, n = this.atBase(); return { day: day, atBase: n, needPeople: W8.people, needDay: W8.day, won: day >= W8.day && n >= W8.people }; };

  World2.prototype.assignDoorGuard = function (p, roomId, shifts) {
    var per = Clock.shiftsPerDay(); if (!p || p.alive === false || p.mission || p.imprisoned || !Array.isArray(shifts) || !shifts.length || !shifts.every(function (x) { return Number.isInteger(x) && x >= 0 && x < per; })) return { ok: false, why: 'cannot guard' };
    var r = this.room(roomId); if (!r || !r.door) return { ok: false, why: 'no security door on that room' };
    var self = this, held = function (s) { return self.people.filter(function (q) { return q !== p && q.alive && q.work && q.work.door === r.id && q.work.shifts.indexOf(s) >= 0; }).length; };
    var full = shifts.some(function (s) { return held(s) >= D.v('securityDoor.guardSlots'); }); if (full) return { ok: false, why: 'the door guard slot is taken' };
    p.work = { room: null, floor: null, door: roomId, shifts: shifts.slice() }; p.role = 'guard'; return { ok: true };
  };
  World2.prototype.doorGuardsOn = function (r, s) { return this.people.filter(function (p) { return p.alive && !p.mission && !p.passedOut && !p.imprisoned && p.work && p.work.door === r.id && p.work.shifts.indexOf(s) >= 0; }).slice(0, D.v('securityDoor.guardSlots')); };
  World2.prototype._coverHour = function (at, pr) {
    W.prototype._coverHour.call(this, at, pr); var self = this;
    if (D.v('storage.guardRooms').indexOf('security door') >= 0 && this.rooms.some(function (r) { return r.door && self.doorGuardsOn(r, at.shift).length > 0; })) this.guardShifts[at.shift] = true;
  };
  World2.prototype.snapshot = function () {
    var s = W.prototype.snapshot.call(this), self = this;
    s.m1b = { materials: this.materials, tyranny: this.tyranny.steps, moraleBase: this.moraleBase, kit: this.kit, researchDone: Object.keys(this.research.done).sort(), researchActive: this.research.active.map(function (p) { return [p.kind, p.progress]; }),
      builds: this.builds.map(function (b) { return [b.kind, b.type || b.room, b.doneAt]; }), doors: this.rooms.map(function (r) { return r.door ? [r.id, r.door.open] : null; }), cleanups: this.cleanups.map(function (c) { return [c.state, c.doneAt]; }),
      sab: this.firstSabotage, cap: this.firstCapture, exile: this.exileState, names: this.people.map(function (p) { return [p.name, p.morale, p.xp, p.weapons.slice()]; }), caps: this.people.map(function (p) { return [p.moraleCap === undefined ? null : p.moraleCap, !!p.capBelow, p.moraleState || null]; }), missions: this.missions.map(function (m) { return [m.id, m.until, m.resolved, m.result || null]; }) };
    return s;
  };

  function Game(seed, opts) { this.seed = seed; this.opts = opts || {}; this.world = new World2(Object.assign({ seed: seed }, this.opts)); this.acts = []; }
  var ACTS = {
    assign: function (w, a) { w.assign(w.person(a.pid), a.rid, a.shifts); }, unassign: function (w, a) { w.unassign(w.person(a.pid)); }, maintenance: function (w, a) { w.assignMaintenance(w.person(a.pid), a.floor, a.shifts); },
    ration: function (w, a) { FD.rationAmount(a.tier); (a.pid === 'all' ? w.people : [w.person(a.pid)]).forEach(function (p) { p.ration = a.tier; }); }, seed: function (w, a) { w.setSeedShare(a.pct); },
    equip: function (w, a) { return w.equip(w.person(a.pid), a.kind); }, unequip: function (w, a) { return w.unequip(w.person(a.pid)); }, soldier: function (w, a) { w.makeSoldier(w.person(a.pid)); },
    build: function (w, a) { return w.build(a.type, a.floor); }, upgrade: function (w, a) { return w.upgrade(w.room(a.rid)); }, destroy: function (w, a) { return w.destroyRoom(w.room(a.rid)); },
    door: function (w, a) { return w.buildDoor(w.room(a.rid)); }, shutoff: function (w, a) { w.room(a.rid).manualOff = !!a.off; }, research: function (w, a) { return w.startResearch(a.kind, { hours: a.hours }); },
    cleanup: function (w, a) { return w.startCleanup(a.i); }, pickmission: function (w, a) { return w.sendMission(a.pids.map(function (i) { return w.person(i); }), a.type); }, mission: function (w, a) { return w.sendTeam(a.pids.map(function (i) { return w.person(i); }), a.distance, a.difficulty); },
    rename: function (w, a) { return w.rename(w.person(a.pid), a.name); }, tribunal: function (w, a) { return w.holdTribunal(a.pid, a.verdict, { judgeVotes: a.judgeVotes, skipJudges: a.skip }); },
    exile: function (w, a) { return w.exilePerson(w.person(a.pid), a.self); }, real: function (w, a) { w.advanceReal(a.ms, a.open); }, wave: function (w) { return w.zombieWave(); },
    admit: function (w, a) { return w.admit(w.person(a.pid), w.room(a.rid)); }, discharge: function (w, a) { return w.discharge(w.person(a.pid)); },
    capture: function (w) { w.reportCapture(); }, testzombie: function (w, a) { return w.prisonerToZombie(w.person(a.pid)); }, sabotage: function (w, a) { w.reportSabotage(a.pid ? w.person(a.pid) : null); },
    eatseed: function (w, a) { return w.eatSeed(a.n); }, seedplot: function (w, a) { return w.setSeedPlot(w.person(a.pid), a.on); }, builder: function (w, a) { return w.assignBuilder(w.person(a.pid), a.shifts); }, startbuilder: function (w, a) { return w.startBuilder(w.person(a.pid), a.shift); }, doorguard: function (w, a) { return w.assignDoorGuard(w.person(a.pid), a.rid, a.shifts); }
  };
  Game.prototype.act = function (name, args) {
    if (!ACTS[name]) throw new Error('unknown act ' + name);
    var r = ACTS[name](this.world, args || {}); this.acts.push({ h: this.world.hour, a: name, args: args || {} }); return r;
  };
  Game.prototype.run = function (hours) { this.world.runHours(hours); };

  World2.prototype.toState = function () {
    var st = {}, self = this; Object.keys(this).forEach(function (k) { if (k === 'rng') st.rngState = self.rng.getState(); else if (typeof self[k] !== 'function') st[k] = self[k]; });
    return JSON.parse(JSON.stringify(st));
  };
  World2.fromState = function (state) {
    if (D.v('save.kind') !== 'snapshot') throw new Error('save.kind: only snapshot saves are built');
    var st = JSON.parse(JSON.stringify(state)), w = new World2({ seed: st.seed, rooms: [], people: 0 });
    Object.keys(w).forEach(function (k) { if (k !== 'rng' && !(k in st)) delete w[k]; });
    Object.keys(st).forEach(function (k) { if (k !== 'rngState') w[k] = st[k]; });
    w.rng = Rng.make(st.seed); w.rng.setState(st.rngState);
    w.people.forEach(function (p) { FD.hungerEnsure(p); }); if (typeof w.dayShort !== 'number') w.dayShort = 0;
    return w;
  };
  function saveError(why) { return new Error('save refused: ' + why); }
  function validateState(st) {
    if (!st || typeof st !== 'object') throw saveError('no state');
    ['rooms', 'people', 'events', 'builds', 'cleanups', 'missions'].forEach(function (k) { if (!Array.isArray(st[k])) throw saveError('state.' + k + ' is missing'); });
    ['research', 'exileState', 'tyranny', 'kit'].forEach(function (k) { if (!st[k] || typeof st[k] !== 'object') throw saveError('state.' + k + ' is missing'); });
    if (typeof st.rngState !== 'number' || typeof st.hour !== 'number' || st.hour < 0 || st.hour !== Math.floor(st.hour)) throw saveError('state has no valid clock or random state');
  }
  var MIGRATIONS = {};

  MIGRATIONS[D.v('engine.saveReplayVersion')] = function (o) {
    if (D.v('save.oldReplay') !== 'migrate') throw saveError('old v2 replay save: a new game is needed');
    if (!Array.isArray(o.acts) || typeof o.seed !== 'number') throw saveError('old save is damaged');
    o.acts.forEach(function (a) { if (!a || !ACTS[a.a]) throw saveError('old save has an unknown act "' + (a && a.a) + '"'); });
    var g = new Game(o.seed, o.opts), failed = [];
    o.acts.forEach(function (a) {
      if (a.h > g.world.hour) g.run(a.h - g.world.hour);
      var r; try { r = ACTS[a.a](g.world, a.args || {}); } catch (e) { r = { ok: false, why: String(e.message) }; }
      if (r && r.ok === false) failed.push({ hour: a.h, act: a.a, why: r.why });
    });
    if (o.hour > g.world.hour) g.run(o.hour - g.world.hour);
    return { v: o.v + 1, seed: o.seed, hour: g.world.hour, opts: g.opts, state: g.world.toState(), migration: { from: o.v, how: 'replayed ' + o.acts.length + ' acts under the current rules', failedActs: failed } };
  };
  function migrate(o) {
    var cur = D.v('engine.saveVersion');
    if (!o || typeof o !== 'object' || typeof o.v !== 'number') throw saveError('not a Dead World save');
    if (o.v > cur) throw saveError('saved by a newer version of the game (v' + o.v + ', this game reads up to v' + cur + ')');
    var steps = [];
    while (o.v < cur) {
      var f = MIGRATIONS[o.v]; if (!f) throw saveError('old save (v' + o.v + '): a new game is needed');
      var from = o.v; o = f(o); if (o.v !== from + 1) throw saveError('migration from v' + from + ' did not reach v' + (from + 1)); steps.push(from);
    }
    o.migratedFrom = steps.length ? steps[0] : null; return o;
  }
  Game.prototype.save = function (opts) {
    var o = { v: D.v('engine.saveVersion'), seed: this.seed, hour: this.world.hour, opts: this.opts, state: this.world.toState() };
    if (opts && opts.debugTrail) o.debugActs = this.acts; return JSON.stringify(o);
  };
  Game.load = function (text) {
    var s; try { s = typeof text === 'string' ? JSON.parse(text) : JSON.parse(JSON.stringify(text)); } catch (e) { throw saveError('the file is damaged'); }
    var note = null; s = migrate(s); note = s.migration || null;
    if (typeof s.seed !== 'number' || !s.state || s.state.seed !== s.seed) throw saveError('seed does not match the state');
    validateState(s.state);
    var g = new Game(s.seed, s.opts); g.world = World2.fromState(s.state); g.acts = Array.isArray(s.debugActs) ? s.debugActs.slice() : []; g.migration = note; return g;
  };
  return { World2: World2, Game: Game, SAVE_KEY: SAVE_KEY, ACTS: ACTS, MIGRATIONS: MIGRATIONS, migrate: migrate };
});

