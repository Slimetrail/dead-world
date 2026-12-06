(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js'), require('./mood-lines-data.js')); else root.DWCard = factory(root.DWData, root.DWRng, root.DWMoodLines); })(typeof self !== 'undefined' ? self : this, function (D, Rng, MOOD) {
  'use strict';
  var STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
    'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
    'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'];
  var CODE = { LO: 'low', MD: 'mid', HI: 'high' }, VCODE = { TY: 'tyrant', NE: 'neutral', BE: 'benevolent' };
  function rngFor(seed, pid) { return Rng.make(seed + D.v('engine.salt.card') + pid * D.v('engine.salt.names')); }

  function moralePct(p) {
    var ceil = p.breakCeiling || 1, pct = (p.breakScore == null ? ceil : p.breakScore) / ceil * D.v('engine.percent') + (p.morale || 0) * D.proposed('card.moraleBands').perStep;
    return Math.max(0, Math.min(D.v('engine.percent'), Math.round(pct)));
  }
  function moraleBand(pct) { var b = D.proposed('card.moraleBands'); return pct < b.lowBelowPct ? 'low' : pct >= b.highFromPct ? 'high' : 'mid'; }
  function leaderView(world, p) {
    var c = D.proposed('card.leaderView'), score = (world.tyranny ? world.tyranny.steps : 0) + (c.traitBias[p.trait] || 0);
    return score >= c.tyrantAt ? 'tyrant' : score <= -c.benevolentAt ? 'benevolent' : 'neutral';
  }
  function moodId(band, view, pid) {
    var a = Object.keys(CODE).filter(function (k) { return CODE[k] === band; })[0], b = Object.keys(VCODE).filter(function (k) { return VCODE[k] === view; })[0];
    return 'MOOD-' + a + '-' + b + '-' + (pid % D.v('card.moodVariants') + 1);
  }
  function lineById(id) { return MOOD.lines.filter(function (l) { return l.id === id; })[0] || null; }
  function firstName(name) { return String(name || '').split(' ')[0]; }

  function card(world, p, opts) {
    var r = rngFor(world.seed, p.id), a = D.proposed('card.age'), i = D.proposed('card.intelligence');
    var age = a.min + r.int(a.max - a.min + 1), intel = i.min + r.int(i.max - i.min + 1), state = STATES[r.int(STATES.length)];
    var pct = moralePct(p), band = moraleBand(pct), view = leaderView(world, p), id = moodId(band, view, p.id), ln = lineById(id);
    var dead = p.alive === false;
    return { id: p.id, dead: dead, name: p.name || 'Survivor', state: state, age: age, intelligence: intel, health: p.health, healthMax: D.v('health.max'), hunger: typeof p.hunger === 'number' ? Math.round(p.hunger) : null, morale: pct, band: band, view: view, traits: [p.trait],
      moodId: dead ? null : id, moodPlace: !dead && ln ? ln.place : null, line: !dead && ln ? ln.text.replace(/\{name\}/g, firstName(p.name)) : '', face: { variant: (opts && opts.index != null ? opts.index : p.id) } };
  }
  return { card: card, moralePct: moralePct, moraleBand: moraleBand, leaderView: leaderView, moodId: moodId, lineById: lineById, STATES: STATES, draft: function () { return !MOOD.final; } };
});

