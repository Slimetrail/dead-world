(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rules-clock.js'), require('./rules-staffing.js'), require('./rules-grime.js'), require('./rules-food.js'));
  else root.DWPanelData = factory(root.DWClock, root.DWStaffing, root.DWGrime, root.DWFood);
})(typeof self !== 'undefined' ? self : this, function (Clock, ST, GR, FD) {
  'use strict';
  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] == null ? m : o[k]; }); }
  function onShift(p, s) { return !!(p.work && p.work.shifts.indexOf(s) >= 0); }

  function foodDays(world) {
    var need = 0; world.people.forEach(function (p) { if (p.alive) need += FD.rationAmount(p.ration || 'full'); });
    return need > 0 ? Math.floor(world.food / need) : null;
  }

  function openSlotInfo(w, rid, s) { var o = w.openSlotAt ? w.openSlotAt(rid, s) : null; if (!o) return null; var p = w.people.filter(function (q) { return q.id === o.pid; })[0]; return { pid: o.pid, name: p && p.work && p.work.build ? (p.name || '#' + p.id) : null }; }
  function info(base, rid, T) {
    var w = base.world, room = w.room(rid); if (!room) return null;
    var now = Clock.at(w.hour).shift, per = Clock.shiftsPerDay(), cap = ST.slots(room.type, room.slotUpgrades);
    var free = w.people.filter(function (p) { return p.alive && !p.work && !p.mission; }).length, shifts = [], s;
    for (s = 0; s < per; s++) {
      var who = w.people.filter(function (p) { return p.alive && p.work && p.work.room === room.id && onShift(p, s); });
      shifts.push({ n: s + 1, now: s === now, cap: cap, people: who.map(function (p) { return { id: p.id, name: p.name || null, tired: p.tired, passedOut: !!p.passedOut, shifts: p.work.shifts.slice() }; }), canAdd: free > 0 && who.length < cap, open: openSlotInfo(w, room.id, s) });
    }
    var pw = base.power(), mine = pw.rooms.filter(function (o) { return o.id === room.id; })[0] || null, here = w.workersOn(room, now).length, out = [];
    out.push({ id: 'workers', text: fill(T.workersNow, { n: here }) });
    if (mine) out.push({ id: 'power', text: mine.powered ? fill(T.power, { n: mine.draw }) : T.noPower });
    var rk = (pw.priority || []).filter(function (o) { return o.id === room.id; })[0];
    if (rk && T.priority) out.push({ id: 'priority', text: fill(T.priority, { n: rk.rank, t: pw.priority.length }) });
    if (T.idleStaff) base.idleStaff().filter(function (x) { return x.room === room.id; }).forEach(function (x) { out.push({ id: 'idleStaff', text: fill(T.idleStaff, { n: x.idle, s: x.shift + 1, c: x.slots }) }); });
    if (room.type === 'power plant') out.push({ id: 'made', text: fill(T.made, { n: pw.made }) });
    if (room.type === 'hydroponics' && mine && !mine.powered && here > 0) out.push({ id: 'staffedNoPower', text: T.staffedNoPower });
    if (room.type === 'hydroponics' && w.lastCropLost && T.rootsDied && w.hour - w.lastCropLost.hour <= Clock.hoursPerDay()) out.push({ id: 'rootsDied', text: T.rootsDied });
    if (typeof room.grime === 'number') out.push({ id: 'grime', text: fill(T.grime, { s: T.grimeStates[GR.art(room.grime)] || GR.art(room.grime) }) });
    if ((room.type === 'storage' || room.type === 'quartermaster') && T.seedFilling && w.seedCrowdsFood && w.seedCrowdsFood()) out.push({ id: 'seedFilling', text: T.seedFilling });
    if (room.type === 'storage' || room.type === 'quartermaster') { var d = foodDays(w); if (d != null) out.push({ id: 'foodDays', text: fill(T.foodDays, { n: d }) }); }
    var busy = w.builds.some(function (b) { return b.room === room.id; });
    return { id: room.id, type: room.type, now: now, shifts: shifts, readouts: out, off: !!room.manualOff, busy: busy, canUpgrade: !busy, free: free, hasWorkers: cap > 0, tier: room.tier, upgradeUnlocked: !!(w.upgradeUnlocked && w.upgradeUnlocked()), upgradeOffer: w.upgradeOffer ? w.upgradeOffer(room) : null };
  }
  function personLine(p, T) { return (p.name || '#' + p.id) + ' ' + (p.passedOut ? T.passedOut : fill(T.tired, { n: p.tired })); }
  return { info: info, foodDays: foodDays, personLine: personLine, fill: fill };
});

