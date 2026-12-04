(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWFood = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function perFarmerDay() { if (D.v('food.harvestTiming') !== 'oneSeventhPerDay') throw new Error('food.harvestTiming: only 1/7 per day is built'); return D.v('food.farmerWeek') / D.v('week.days'); }

  function dayHarvest(farmersByShift) {
    var staffed = farmersByShift.filter(function (n) { return n > 0; }).length;
    if (!staffed) return 0;
    var crops = Math.max.apply(null, farmersByShift);
    return perFarmerDay() * crops * (1 + D.v('hydro.extraShiftSpeed') * (staffed - 1));
  }
  function splitSeed(harvest, seedPct) { var s = harvest * seedPct; return { food: harvest - s, seed: s }; }
  function rationAmount(tier) { var t = D.v('ration.tiers'); if (!(tier in t)) throw new Error('unknown ration tier ' + tier); return t[tier] * D.v('food.eatPerPersonDay'); }

  function eat(stock, people) {
    var need = 0; people.forEach(function (p) { need += rationAmount(p.ration || 'full'); });
    var eaten = Math.min(stock, need);
    return { stock: stock - eaten, eaten: eaten, need: need, short: need - eaten };
  }
  function startStock() { return D.v('food.startStock'); }
  return { perFarmerDay: perFarmerDay, dayHarvest: dayHarvest, splitSeed: splitSeed, rationAmount: rationAmount, eat: eat, startStock: startStock };
});

