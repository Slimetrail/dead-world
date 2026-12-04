(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-staffing.js')); else root.DWPower = factory(root.DWData, root.DWStaffing); })(typeof self !== 'undefined' ? self : this, function (D, ST) {
  'use strict';
  function tierIdx(tier, arr) { return Math.max(1, Math.min(arr.length, tier || 1)) - 1; }

  function plantOutput(room) {
    var w = Math.min(room.workers || 0, ST.slots('power plant', room.slotUpgrades));
    return w * D.v('plant.perWorkerByTier')[tierIdx(room.tier, D.v('plant.perWorkerByTier'))];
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

  function resolve(rooms, rng) {

    if (D.v('power.storageBetweenShifts') !== 'none') throw new Error('power.storageBetweenShifts: only none is built');
    var supply = 0;
    rooms.forEach(function (r) { if (r.type === 'power plant') supply += plantOutput(r); });
    var fixed = 0;
    rooms.forEach(function (r) { if (r.type === 'barracks') fixed += draw(r); });
    var out = rooms.map(function (r) { return { id: r.id, type: r.type, draw: draw(r), powered: true, cut: false, manualOff: !!r.manualOff }; });

    out.forEach(function (o) { if (o.manualOff && !isFixed(o.type)) { o.powered = false; o.draw = 0; } });
    var blackout = supply <= 0;
    var budget = Math.max(0, supply - fixed);
    var cand = out.filter(function (o) { return !isFixed(o.type) && o.powered && o.draw > 0; });
    var demand = cand.reduce(function (a, o) { return a + o.draw; }, 0);
    var state = blackout ? 'blackout' : 'ok';
    if (blackout) { out.forEach(function (o) { if (!isFixed(o.type)) { o.powered = false; o.cut = true; } }); }
    else if (demand > budget) {
      state = 'overdraw';
      var pool = cand.slice(), left = demand;
      while (left > budget && pool.length) { var i = Math.floor(rng.next() * pool.length), o = pool.splice(i, 1)[0]; o.powered = false; o.cut = true; left -= o.draw; }
    }
    var used = fixed;
    out.forEach(function (o) { if (o.powered && !isFixed(o.type)) used += o.draw; });
    return { supply: supply, budget: budget, demand: demand, used: used, state: state, rooms: out };
  }

  function workerDraw() { return D.v('draw.maintenance'); }
  return { workerDraw: workerDraw, plantOutput: plantOutput, draw: draw, resolve: resolve, knows: knows };
});

