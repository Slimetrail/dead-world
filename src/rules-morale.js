(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWMorale = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var KEY = { 'barracks': 'barracks', 'medical': 'medical', 'prison': 'prison', 'biochemistry': 'biochemistry', 'torture': 'torture', 'rec room': 'recRoom' };
  function roomMod(type, tier) {
    var k = KEY[type]; if (!k) return 0; var m = D.v('morale.roomMods')[k];
    return Array.isArray(m) ? m[Math.max(1, Math.min(m.length, tier || 1)) - 1] : m;
  }

  function floorNet(rooms) { return rooms.reduce(function (a, r) { return a + roomMod(r.type, r.tier) * (r.occupants || 0); }, 0); }

  function dayDelta(kind) { return kind === 'dormBed' ? D.v('morale.dormBed') : kind === 'cafeteria' ? D.v('morale.cafeteria') : kind === 'barracksOverflow' ? D.v('morale.barracksOverflow') : 0; }

  function capDrop(cap, morale) { return morale < cap * D.v('morale.capDropThreshold') ? cap - D.v('morale.capDropPoints') : cap; }
  function scared(cap, morale) { return morale < cap * D.v('morale.scared').below; }
  function superHappy(cap, morale) { return morale > cap * D.v('morale.superHappy').above; }
  function outputMult(cap, morale) { return scared(cap, morale) ? D.v('morale.scared').outputMult : superHappy(cap, morale) ? D.v('morale.superHappy').outputMult : 1; }
  function eatMult(cap, morale) { return superHappy(cap, morale) ? D.v('morale.superHappy').eatMult : 1; }

  function capFor(trait) {
    var e = D.peek('morale.capByTrait'); if (!e || !e.active || e.inert) return null;
    var v = e.v && typeof e.v === 'object' ? e.v[trait] : null; return typeof v === 'number' ? v : null;
  }
  function capStep(p) {
    if (typeof p.moraleCap !== 'number') { p.moraleState = null; return null; }
    var below = p.morale < p.moraleCap * D.v('morale.capDropThreshold'), ev = null;
    if (below && !p.capBelow) { var from = p.moraleCap; p.moraleCap = Math.max(0, capDrop(from, p.morale)); ev = { type: 'capDrop', person: p.id, from: from, to: p.moraleCap }; }
    p.capBelow = below;
    p.moraleState = scared(p.moraleCap, p.morale) ? 'scared' : superHappy(p.moraleCap, p.morale) ? 'superHappy' : null;
    return ev;
  }
  function outputMultFor(p) { return typeof p.moraleCap === 'number' ? outputMult(p.moraleCap, p.morale) : 1; }
  function eatMultFor(p) { return typeof p.moraleCap === 'number' ? eatMult(p.moraleCap, p.morale) : 1; }

  function stackInit(p) { p.stacks = []; return p; }
  function addVisit(p, points, day, cap) { p.stacks.push({ points: points, day: day }); return capStacks(p, cap); }
  function stackTotal(p) { return p.stacks.reduce(function (a, s) { return a + s.points; }, 0); }
  function capStacks(p, cap) { var over = stackTotal(p) - cap; while (over > 0 && p.stacks.length) { var s = p.stacks[0], cut = Math.min(over, s.points); s.points -= cut; over -= cut; if (s.points <= 0) p.stacks.shift(); } return stackTotal(p); }
  function fade(p, day) { p.stacks = p.stacks.filter(function (s) { return day - s.day < D.v('morale.visitStackFadeDays'); }); return stackTotal(p); }
  function wipe(p) { if (D.v('visit.stackWipe')) p.stacks = []; return stackTotal(p); }

  function tyrannyInit() { return { steps: 0, log: [] }; }
  function tyrannyMove(t, mover, n) {
    var amount;
    switch (mover) {
      case 'judgeOverruled': amount = n * D.v('tyranny.judgeOverruled').stepsPerJudge; break;
      case 'prisonerToZombie': amount = D.v('prisoner.toZombieCost').tyrannyStep; break;
      case 'hunger': amount = n;  break;
      case 'recRoom': amount = D.v('tyranny.recRoom')[Math.max(1, Math.min(D.v('tyranny.recRoom').length, n || 1)) - 1]; break;
      default: amount = 0;
    }
    t.steps += amount; t.log.push({ mover: mover, amount: amount }); return amount;
  }
  return { roomMod: roomMod, floorNet: floorNet, dayDelta: dayDelta, capDrop: capDrop, scared: scared, superHappy: superHappy, outputMult: outputMult, eatMult: eatMult, capFor: capFor, capStep: capStep, outputMultFor: outputMultFor, eatMultFor: eatMultFor,
    stackInit: stackInit, addVisit: addVisit, stackTotal: stackTotal, fade: fade, wipe: wipe, tyrannyInit: tyrannyInit, tyrannyMove: tyrannyMove };
});

