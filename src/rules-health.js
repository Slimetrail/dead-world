(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWHealth = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function init(p) { p.health = D.v('health.max'); p.biteDays = null; p.acid = false; return p; }
  function wounded(p) { return p.health <= D.v('health.woundedAt'); }
  function wound(p, kind) {
    var a = D.v('wound.amounts'); if (!(kind in a)) throw new Error('unknown wound ' + kind);
    var ev = [];
    p.health = Math.max(0, p.health - a[kind]);
    if (kind === 'acid') p.acid = true;
    if (kind === 'bite' && p.biteDays == null) p.biteDays = D.v('bite.clockDays');
    if (p.health === 0 && p.alive !== false) { p.alive = false; ev.push({ type: 'death', person: p.id, cause: kind }); }
    return ev;
  }

  function dayPass(p, inMedical) {
    var ev = [];
    if (p.alive === false) return ev;
    if (p.acid) { p.health = Math.max(0, p.health - D.v('wound.acidPerDay')); if (p.health === 0) { p.alive = false; ev.push({ type: 'death', person: p.id, cause: 'acid' }); return ev; } }

    if (inMedical) { if (D.v('medical.healWho') !== 'patientsInMedicalBed' || D.v('medical.healThreshold') !== 'none') throw new Error('medical.healWho and medical.healThreshold: only patients in a bed, no threshold, are built'); p.health = Math.min(D.v('health.max'), p.health + D.v('medical.healPerDay')); }
    if (p.biteDays != null) { p.biteDays -= 1; if (p.biteDays <= 0) ev.push({ type: 'biteClockEnd', person: p.id }); }
    return ev;
  }

  function starve(p, amount) {
    var ev = []; if (p.alive === false) return ev;
    p.health = Math.max(0, p.health - amount);
    if (p.health === 0) { p.alive = false; ev.push({ type: 'death', person: p.id, cause: 'hunger' }); }
    return ev;
  }
  function treatAcid(p) { p.acid = false; }
  function turnChance(index) { return D.v('bite.turnChances')[index]; }
  function turnCheck(p, index, rng) { var turns = rng.next() < turnChance(index); p.biteDays = null; if (turns) { p.alive = false; p.turned = true; } return { type: turns ? 'turn' : 'survive', person: p.id }; }

  function r0(kind) { var r = D.v('disease.R0'); if (!(kind in r)) throw new Error('unknown disease ' + kind); return r[kind]; }

  function untreatedOutcome(kind) {
    if (kind === 'plague') return D.v('disease.plague').untreated;
    if (kind === 'pneumonia') return D.v('disease.flu').untreatedPneumonia;
    if (kind === 'cold' || kind === 'flu') return null;
    throw new Error('unknown disease ' + kind);
  }
  function fluBecomes() { return D.v('disease.flu').becomes; }
  function quickFixes() { return D.v('disease.quickFix').slice(); }
  function coldRule() { return Object.assign({}, D.v('disease.cold')); }
  return { init: init, wounded: wounded, wound: wound, starve: starve, dayPass: dayPass, treatAcid: treatAcid, turnChance: turnChance, turnCheck: turnCheck, r0: r0, untreatedOutcome: untreatedOutcome, fluBecomes: fluBecomes, quickFixes: quickFixes, coldRule: coldRule };
});

