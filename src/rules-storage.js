(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWStorage = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function capacity(tier) { var c = D.v('storage.capacity'); return c[Math.max(1, Math.min(c.length, tier || 1)) - 1]; }
  function add(stock, amount, tier) { return Math.min(capacity(tier), stock + amount); }
  function dayLoss(stock, guarded) { return guarded ? 0 : stock * D.v('storage.lossNoGuardPerDay'); }
  function endOfDay(stock, guarded) { return stock - dayLoss(stock, guarded); }
  return { capacity: capacity, add: add, dayLoss: dayLoss, endOfDay: endOfDay };
});

