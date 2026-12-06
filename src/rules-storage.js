(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWStorage = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function capacity(tier) { var c = D.v('storage.capacity'); return c[Math.max(1, Math.min(c.length, tier || 1)) - 1]; }
  function add(stock, amount, tier) { return Math.min(capacity(tier), stock + amount); }
  function dayLoss(stock, guarded) { return guarded ? 0 : stock * D.v('storage.lossNoGuardPerDay'); }
  function endOfDay(stock, guarded) { return stock - dayLoss(stock, guarded); }

  function cap(tiers) { return tiers && tiers.length ? tiers.reduce(function (a, t) { return a + capacity(t); }, 0) : D.v('storage.noRoomCap'); }
  function capFor(hasStorageRoom, tier) { return hasStorageRoom ? cap([tier || 1]) : cap([]); }

  function applyCap(food, seed, c) { var sd = D.v('storage.countsSeed') ? (seed || 0) : 0, over = Math.max(0, food + sd - c), cutF = Math.min(food, over); return { food: food - cutF, seed: (seed || 0) - (over - cutF), lost: over }; }
  return { cap: cap, capFor: capFor, applyCap: applyCap, capacity: capacity, add: add, dayLoss: dayLoss, endOfDay: endOfDay };
});

