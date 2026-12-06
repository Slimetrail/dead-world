(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-staffing.js'), require('./rules-clock.js')); else root.DWPower = factory(root.DWData, root.DWStaffing, root.DWClock); })(typeof self !== 'undefined' ? self : this, function (D, ST, Clock) {
  'use strict';
  function tierIdx(tier, arr) { return Math.max(1, Math.min(arr.length, tier || 1)) - 1; }

  function plantOutput(room) {
    var heads = Math.min(room.workers || 0, ST.slots('power plant', room.slotUpgrades));
    var w = Math.min(room.effWorkers == null ? room.workers || 0 : room.effWorkers, ST.slots('power plant', room.slotUpgrades));

    return w * ST.speed(heads) * D.v('plant.perWorkerByTier')[tierIdx(room.tier, D.v('plant.perWorkerByTier'))];
  }

  function draw(room) {
    var w = room.workers || 0, t = room.type, d;
    switch (t) {
      case 'power plant': return D.v('plant.selfDraw');
      case 'command center': return D.v('draw.commandCenter');
      case 'barracks': return D.v('draw.barracks');
      case 'hydroponics': d = D.v('draw.hydroponics'); return w > 0 ? d.perWorker * w : d.idle;
      case 'engineering': d = D.v('draw.engineering'); return w > 0 ? d.base + d.perWorker * w : D.v('power.emptyRoom');
      case 'fabrication': d = D.v('draw.fabrication'); return w > 0 ? d.base + d.perWorker * w : D.v('power.emptyRoom');
      case 'armory': d = D.v('draw.armory'); return w > 0 ? d.base + d.perWorker * w : D.v('power.emptyRoom');
      case 'medical': return w > 0 ? D.v('draw.medical') : D.v('power.emptyRoom');
      case 'quartermaster': return w > 0 ? D.v('draw.quartermaster') : D.v('power.emptyRoom');
      case 'livestock': return w > 0 ? D.v('draw.livestock') : D.v('power.emptyRoom');
      case 'torture': return w > 0 ? D.v('draw.torture') : D.v('power.emptyRoom');
      case 'biochemistry': return w > 0 ? D.v('draw.biochemistry') : D.v('power.emptyRoom');
      case 'cafeteria': return w > 0 ? D.v('draw.cafeteria') : D.v('power.emptyRoom');
      case 'training': return (room.trainees || 0) > 0 ? D.v('draw.training') : D.v('power.emptyRoom');
      case 'rec room': return (room.occupants || 0) > 0 ? D.v('draw.recRoomByTier')[tierIdx(room.tier, D.v('draw.recRoomByTier'))] : D.v('power.emptyRoom');
      case 'entrance': return entranceDraw(room);
      case 'security door': return D.v('draw.securityDoor');
      case 'storage': case 'stairs': case 'dormitory': case 'prison': return D.v('draw.zeroRooms');
      default: throw new Error('no power row for room type ' + t);
    }
  }
  function entranceDraw(room) {
    var sum = D.v('draw.entranceTier1'), it = room.items || {}, t = room.tier || 1;
    ['draw.entranceTier2Items', 'draw.entranceTier3Items'].forEach(function (key) {
      if (t < D.peek(key).tier) return;
      var a = D.v(key); Object.keys(a).forEach(function (k) { if (it[k] && !it[k + 'Off']) sum += a[k]; });
    });
    return sum;
  }
  var KNOWN = ['security door', 'power plant', 'command center', 'barracks', 'hydroponics', 'engineering', 'fabrication', 'armory', 'medical', 'quartermaster', 'livestock', 'torture', 'biochemistry', 'cafeteria', 'training', 'rec room', 'entrance', 'storage', 'stairs', 'dormitory', 'prison'];
  function knows(type) { return KNOWN.indexOf(type) >= 0; }
  function isFixed(type) { return type === 'command center' || type === 'barracks' || type === 'power plant'; }

  var TIERS = ['critical', 'high', 'normal', 'low'];
  var TIER_OF = { 'power plant': 'critical', 'command center': 'critical', 'barracks': 'critical', 'security door': 'high', 'medical': 'high', 'hydroponics': 'high', 'entrance': 'high', 'rec room': 'low', 'torture': 'low', 'training': 'low', 'quartermaster': 'normal' };
  function tierOf(type) { return TIER_OF[type] || 'normal'; }
  function tierRank(type) { return TIERS.indexOf(tierOf(type)); }

  function idKey(o) { var id = o.id; if (typeof id === 'number') return id; var m = String(id).split(':'); return Number(m[m.length - 1]); }
  function priorityOrder(cand) {
    return cand.map(function (o, i) { return { o: o, i: i, r: tierRank(o.type) }; }).sort(function (a, b) { return a.r - b.r || (idKey(b.o) - idKey(a.o)) || a.i - b.i; }).map(function (x) { return x.o; });
  }

  function resolve(rooms, rng, mem) {

    if (D.v('power.storageBetweenShifts') !== 'none') throw new Error('power.storageBetweenShifts: only none is built');
    var supply = 0;
    rooms.forEach(function (r) { if (r.type === 'power plant') supply += plantOutput(r); });
    var blackout = supply <= 0;
    var fixed = 0;
    rooms.forEach(function (r) { if (r.type === 'barracks' && !blackout) fixed += draw(r); });
    var out = rooms.map(function (r) { return { id: r.id, type: r.type, draw: draw(r), powered: true, cut: false, manualOff: !!r.manualOff, tier: tierOf(r.type), priority: null }; });

    out.forEach(function (o) { if (o.manualOff && !isFixed(o.type)) { o.powered = false; o.draw = 0; } });

    var res = mem && mem.reserve, resCap = function (o) { return o.draw * D.v('power.barracksReserve').hours; };
    if (blackout) out.forEach(function (o) {
      if (o.type !== 'barracks') return; var need = o.draw, have = res ? (res[o.id] == null ? resCap(o) : res[o.id]) : resCap(o);
      o.draw = 0; o.onReserve = true;
      if (have >= need && need > 0) { have -= need; o.fromReserve = need; } else { o.powered = false; o.dark = true; o.fromReserve = 0; }
      if (res) res[o.id] = have; o.reserveLeft = have;
    });
    var budget = Math.max(0, supply - fixed);
    var cand = out.filter(function (o) { return !isFixed(o.type) && o.powered && o.draw > 0; });
    var demand = cand.reduce(function (a, o) { return a + o.draw; }, 0);
    var state = blackout ? 'blackout' : 'ok';
    var order = priorityOrder(cand);
    order.forEach(function (o, n) { o.priority = n + 1; });

    var rot = D.v('power.rotation'), dDay0 = null;
    if (mem && typeof mem.hour === 'number') { var day0 = Math.floor(mem.hour / Clock.hoursPerDay()); if (!mem.darkDay) mem.darkDay = { day: day0, n: {} }; else if (mem.darkDay.day !== day0) { mem.darkDay.day = day0; mem.darkDay.n = {}; } dDay0 = mem.darkDay.n; }

    var joinMax = rot.joinDarkToday === 'tierMax', today0 = {};
    out.forEach(function (o) {
      if (isFixed(o.type)) return; var n = dDay0 || {};
      if (n[o.id] != null) { today0[o.id] = n[o.id]; return; }
      var m = 0; if (joinMax) out.forEach(function (q) { if (!isFixed(q.type) && tierOf(q.type) === tierOf(o.type) && n[q.id] != null) m = Math.max(m, n[q.id]); });
      today0[o.id] = m;
    });
    if (blackout) { out.forEach(function (o) { if (!isFixed(o.type)) { o.powered = false; o.cut = true; } }); }
    else if (demand > budget) {
      state = 'overdraw';
      var hour = mem && typeof mem.hour === 'number' ? mem.hour : 0, last = (mem && mem.lastDark) || {};
      var cmp = function (x, y) { return x === y ? 0 : x > y ? 1 : -1; };
      var litCap = D.v('power.rotation').litCapHours, lit = function (o) { return Math.min(litCap, last[o.id] == null ? Infinity : hour - last[o.id] - 1); };

      var dRun = (mem && mem.darkRun) || {};
      var shed = order.map(function (o, i) { return { o: o, i: i }; }).sort(function (a, b) {
        var ta = tierRank(b.o.type) - tierRank(a.o.type);
        if (ta) return ta;
        var da = cmp(today0[a.o.id] || 0, today0[b.o.id] || 0); if (da) return da;
        var ra = cmp(dRun[a.o.id] || 0, dRun[b.o.id] || 0); if (ra) return ra;
        var la = cmp(lit(b.o), lit(a.o)); if (la) return la;
        return (b.o.draw - a.o.draw) || (idKey(a.o) - idKey(b.o)) || (a.i - b.i);
      }).map(function (x) { return x.o; });

      var run = mem && mem.litRun ? mem.litRun : {}, capped = function (o) { return tierOf(o.type) !== 'critical' && (run[o.id] || 0) >= litCap ? 1 : 0; };
      shed = shed.map(function (o, k) { return { o: o, k: k }; }).sort(function (a, b) { return (tierRank(b.o.type) - tierRank(a.o.type)) || (capped(b.o) - capped(a.o)) || (a.k - b.k); }).map(function (x) { return x.o; });
      var left = demand, dark = [];
      for (var i = 0; i < shed.length && left > budget; i++) { dark.push(shed[i]); left -= shed[i].draw; if (capped(shed[i])) shed[i].forcedDark = true; }

      dark.slice().sort(function (a, b) { return (tierRank(a.type) - tierRank(b.type)) || ((a.forcedDark ? 1 : 0) - (b.forcedDark ? 1 : 0)) || (today0[b.id] || 0) - (today0[a.id] || 0) || cmp(dRun[b.id] || 0, dRun[a.id] || 0) || (a.draw - b.draw) || (idKey(b) - idKey(a)); }).forEach(function (o) { if (left + o.draw <= budget) { left += o.draw; dark.splice(dark.indexOf(o), 1); o.forcedDark = false; } });
      dark.forEach(function (o) { o.powered = false; o.cut = true; });

      var keep = shed.filter(function (o) { return !o.cut; }).reverse().concat(shed.filter(function (o) { return o.cut; }).reverse());
      keep.forEach(function (o, k) { o.priority = k + 1; });
    }
    if (mem && typeof mem.hour === 'number') {
      if (!mem.litRun) mem.litRun = {};
      if (state === 'overdraw') out.forEach(function (o) { if (isFixed(o.type) || !(o.draw > 0 || o.cut)) return; mem.litRun[o.id] = o.cut ? 0 : (mem.litRun[o.id] || 0) + 1; });
      else Object.keys(mem.litRun).forEach(function (k) { delete mem.litRun[k]; });
    }
    if (mem && typeof mem.hour === 'number') {
      if (!mem.darkRun) mem.darkRun = {};

      out.forEach(function (o) { if (isFixed(o.type)) return; if (o.manualOff) { delete mem.darkDay.n[o.id]; mem.darkRun[o.id] = 0; return; } mem.darkDay.n[o.id] = (today0[o.id] || 0) + (o.cut ? 1 : 0); if (o.cut) mem.darkRun[o.id] = (mem.darkRun[o.id] || 0) + 1; else mem.darkRun[o.id] = 0; });
    }
    if (mem && mem.lastDark && typeof mem.hour === 'number') out.forEach(function (o) { if (o.cut) mem.lastDark[o.id] = mem.hour; });
    var used = fixed;
    out.forEach(function (o) { if (o.powered && !isFixed(o.type)) used += o.draw; });
    if (!blackout && res) out.forEach(function (o) {
      if (o.type !== 'barracks') return; var c = resCap(o), have = res[o.id] == null ? c : res[o.id], put = Math.max(0, Math.min(supply - used, c - have, o.draw));
      if (put > 0) { used += put; have += put; o.charge = put; } res[o.id] = have; o.reserveLeft = have;
    });
    var priority = order.slice().sort(function (a, b) { return a.priority - b.priority; }).map(function (o) { return { id: o.id, type: o.type, tier: o.tier, rank: o.priority, draw: o.draw, powered: o.powered }; });
    return { supply: supply, budget: budget, demand: demand, used: used, state: state, priority: priority, rooms: out };
  }

  function workerDraw() { return D.v('draw.maintenance'); }
  return { workerDraw: workerDraw, plantOutput: plantOutput, draw: draw, resolve: resolve, knows: knows, TIERS: TIERS.slice(), tierOf: tierOf, priorityOrder: priorityOrder };
});

