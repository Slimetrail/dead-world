(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js')); else root.DWExile = factory(root.DWData, root.DWRng); })(typeof self !== 'undefined' ? self : this, function (D, Rng) {
  'use strict';
  function init(seed) { return { seed: seed, rolls: 0, openMs: 0, windowStart: null, pending: [], raiders: [], waves: 0 }; }
  function dice(s) { var r = Rng.make(s.seed + D.v('engine.salt.exile') + s.rolls); s.rolls++; return r; }
  function windowMs() { return D.v('exile.window') * D.v('engine.msPerHour'); }

  function exile(s, id, self) {
    s.pending.push({ id: id, self: !!self }); if (s.windowStart == null) s.windowStart = s.openMs;
    return { type: 'exiled', person: id, self: !!self, windowStartedAtMs: s.windowStart };
  }

  function pass(s, realMs, appOpen) {
    var ev = []; if (!appOpen && D.v('exile.pauseWhileClosed')) return ev;
    s.openMs += realMs;
    if (s.windowStart != null && s.openMs - s.windowStart >= windowMs()) ev = resolve(s);
    return ev;
  }
  function resolve(s) {
    if (D.v('exile.decideAt') !== 'windowEnd') throw new Error('exile.decideAt: only the end of the window is built');
    var ev = [], d = D.v('exile.delay'); if (D.v('exile.delayShape') !== 'uniform') throw new Error('exile.delayShape: only the uniform shape is built');
    s.pending.forEach(function (x) {
      var r = dice(s);
      if (r.next() < D.v('exile.raiderChance')) { var delay = d[0] + r.int(d[1] - d[0] + 1); s.raiders.push({ id: x.id, wave: s.waves + delay }); ev.push({ type: 'raiderChosen' }); }
      else ev.push({ type: 'exileGone', person: x.id });
    });
    s.pending = []; s.windowStart = null; return ev;
  }

  function onWave(s) {
    s.waves++; var here = s.raiders.filter(function (x) { return x.wave <= s.waves; });
    s.raiders = s.raiders.filter(function (x) { return x.wave > s.waves; }); return here.map(function (x) { return x.id; });
  }
  function hordeSize(population) { if (D.v('horde.stepRounding') !== 'wholeSteps') throw new Error('horde.stepRounding: only whole steps are built'); var st = D.v('horde.popStep'); return Math.floor(population / st.people) * st.zombies; }
  function hordeDue() { if (D.peek('horde.interval').inert) return false; throw new Error('a ruled horde interval needs code'); }
  return { init: init, exile: exile, pass: pass, onWave: onWave, hordeSize: hordeSize, hordeDue: hordeDue, windowMs: windowMs };
});

