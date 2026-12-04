(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWBreak = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function startScore(trait) { var t = D.v('break.startByTrait'); if (!(trait in t)) throw new Error('unknown trait ' + trait); return t[trait]; }
  function init(p) { p.breakCeiling = startScore(p.trait); p.breakScore = p.breakCeiling; p.softFail = false; p.hardFail = false; return p; }
  function isArmed(p) { return !!(p.weapons && p.weapons.length > 0); }
  function level(p) { return p.breakScore <= D.v('break.hardFail') ? 'hard' : p.breakScore <= D.v('break.softFail') ? 'soft' : 'ok'; }

  function hit(p, amount, reason) { return setScore(p, p.breakScore - Math.abs(amount), reason); }

  function refill(p, amount, reason) { return setScore(p, p.breakScore + Math.abs(amount), reason); }
  function setScore(p, s, reason) {
    var ev = [], before = level(p);
    p.breakScore = Math.max(0, Math.min(p.breakCeiling, s));
    var after = level(p);
    p.softFail = after !== 'ok'; p.hardFail = after === 'hard';
    if (before !== after) ev.push({ type: 'breakLevel', person: p.id, from: before, to: after, score: p.breakScore, reason: reason || '' });
    return ev;
  }

  function armedAtHardFail(people) { return people.filter(function (p) { return p.alive && isArmed(p) && p.breakScore <= D.v('break.hardFail'); }); }

  function evaluateRiot(people, state) {
    if (!D.v('break.riotSameMoment')) throw new Error('only the same-moment reading is built');
    var ev = [], arm = armedAtHardFail(people), need = D.v('break.riotTrigger');
    var now = arm.length >= need;
    if (now && !state.riot) ev.push({ type: 'riotStart', armedAtHardFail: arm.map(function (p) { return p.id; }) });
    if (!now && state.riot) ev.push({ type: 'riotEnd', armedAtHardFail: arm.length });
    state.riot = now;
    if (!now) arm.forEach(function (p) { if (!state.notedUnderFive[p.id]) { state.notedUnderFive[p.id] = true; ev.push({ type: 'note', note: 'Q79 INERT: armed person at the hard-fail line with fewer than the riot count; nothing happens', person: p.id }); } });
    return ev;
  }
  return { startScore: startScore, init: init, isArmed: isArmed, level: level, hit: hit, refill: refill, armedAtHardFail: armedAtHardFail, evaluateRiot: evaluateRiot };
});

