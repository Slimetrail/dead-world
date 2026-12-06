(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-clock.js')); else root.DWRooms = factory(root.DWData, root.DWClock); })(typeof self !== 'undefined' ? self : this, function (D, Clock) {
  'use strict';
  var COST_KEY = { 'starter': 'starterRooms', 'prison': 'prison', 'quartermaster': 'quartermaster', 'dormitory': 'dormitory', 'rec room': 'recRoom', 'training': 'training', 'fabrication': 'fabrication',
    'biochemistry': 'biochemistry', 'torture': 'torture', 'cafeteria': 'cafeteria', 'livestock': 'livestock', 'engineering': 'engineering', 'storage': 'storage' };
  var STARTERS = ['command center', 'medical', 'power plant', 'hydroponics', 'barracks', 'engineering', 'armory', 'storage'];
  function knowsBuild(type) { return !!COST_KEY[type]; }
  function baseCost(type) { var k = COST_KEY[type]; if (!k) throw new Error('no build cost row for ' + type); var e = D.peek('build.cost.' + k); return e.status === 'PROPOSED' ? D.proposed('build.cost.' + k) : D.v('build.cost.' + k); }

  var TIERS = { 'barracks': function () { return D.v('barracks.beds').length; }, 'dormitory': function () { return D.v('dormitory.beds').length; }, 'rec room': function () { return D.v('recRoom.capacity').length; },
    'cafeteria': function () { return D.v('cafeteria.seats').length; }, 'power plant': function () { return D.v('plant.perWorkerByTier').length; }, 'storage': function () { return D.v('storage.capacity').length; }, 'command center': function () { return D.proposed('commandCenter.tiers').length; } };
  function maxTier(type) { return TIERS[type] ? TIERS[type]() : 1; }
  function upgradeCost(type, newTier) { if (newTier <= 1 || newTier > maxTier(type)) throw new Error('no such upgrade'); if (type === 'command center') return D.proposed('upgrade.lockUpCost'); return D.proposed('upgrade.cost').perTier * newTier; }
  function buildHours() { return D.v('room.buildDaysMax') * Clock.hoursPerDay(); }
  function capacity(type, tier) {
    var rows = { 'barracks': 'barracks.beds', 'dormitory': 'dormitory.beds', 'rec room': 'recRoom.capacity', 'cafeteria': 'cafeteria.seats' }, k = rows[type]; if (!k) return null;
    var a = D.v(k); return a[Math.max(1, Math.min(a.length, tier || 1)) - 1];
  }

  function refund(cost) { var e = D.peek('destroy.refundPct'); return e.inert ? 0 : Math.floor(cost * e.v / D.v('engine.percent')); }
  function cleanupHours() { return D.v('cleanup.weeksPerRoom') * D.v('week.days') * Clock.hoursPerDay(); }

  function doorRooms() { return D.v('securityDoor.rooms').slice(); }
  function doorOk(type) { return doorRooms().indexOf(type) >= 0; }
  function doorCost(type) { if (!doorOk(type)) throw new Error('no door for ' + type); return D.proposed('securityDoor.cost.build.' + type); }
  function doorBuildHours() { return Math.min(D.proposed('securityDoor.time.build'), D.v('room.buildDaysMax')) * Clock.hoursPerDay(); }
  function doorDraw() { return D.v('securityDoor.draw'); }

  function buildTypes() { return Object.keys(COST_KEY).filter(function (t) { return t !== 'starter'; }); }
  return { buildTypes: buildTypes, knowsBuild: knowsBuild, baseCost: baseCost, maxTier: maxTier, upgradeCost: upgradeCost, buildHours: buildHours, capacity: capacity, refund: refund, cleanupHours: cleanupHours,
    doorRooms: doorRooms, doorOk: doorOk, doorCost: doorCost, doorBuildHours: doorBuildHours, doorDraw: doorDraw, STARTERS: STARTERS };
});

