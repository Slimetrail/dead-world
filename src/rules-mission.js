(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js')); else root.DWMission = factory(root.DWData, root.DWRng); })(typeof self !== 'undefined' ? self : this, function (D, Rng) {
  'use strict';
  function gateOpen(plantWorkersOnShift) { return plantWorkersOnShift >= D.v('mission.gate.plantWorkersNeeded'); }

  var DIFFS = ['easy', 'medium', 'hard'];
  function types() { return D.v('mission.types').slice(); }
  function rollOffers(seed, day, population) {
    var rng = Rng.make(seed + D.v('engine.salt.missions') + day * D.v('engine.salt.names')), ts = types(), out = {};
    if (population < D.v(D.v('mission.offer.smallBase').people)) {
      var pool = DIFFS.slice();
      for (var i = pool.length - 1; i > 0; i--) { var j = rng.int(i + 1), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      ts.forEach(function (k, n) { out[k] = pool[n]; });
    } else if (D.v('mission.offer.bigBase')) {
      var odds = D.proposed('mission.offer.odds'), total = DIFFS.reduce(function (a, d) { return a + odds[d]; }, 0);
      ts.forEach(function (k) { var r = rng.next() * total, d = DIFFS[DIFFS.length - 1]; for (var n = 0; n < DIFFS.length; n++) { if (r < odds[DIFFS[n]]) { d = DIFFS[n]; break; } r -= odds[DIFFS[n]]; } out[k] = d; });
    }
    return out;
  }
  function distanceFor(difficulty) { return D.v('mission.diffByDistance')[difficulty]; }

  function reward(type, difficulty) { var r = D.proposed('mission.reward'); if (!r[type]) throw new Error('unknown mission type ' + type); return { kind: type, amount: r[type][difficulty] }; }
  return { gateOpen: gateOpen, types: types, DIFFS: DIFFS, rollOffers: rollOffers, distanceFor: distanceFor, reward: reward };
});

