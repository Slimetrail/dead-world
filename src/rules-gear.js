(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-clock.js')); else root.DWGear = factory(root.DWData, root.DWClock); })(typeof self !== 'undefined' ? self : this, function (D, Clock) {
  'use strict';
  function ammoCost(kind, packsOfTen) { var c = D.v('ammo.costPer10'); if (!(kind in c)) throw new Error('unknown ammo ' + kind); return c[kind] * packsOfTen; }
  function tierIdx(tier, a) { if (tier < 1 || tier > a.length) throw new Error('no armor tier ' + tier); return tier - 1; }
  function armorDurability(tier) { var a = D.v('armor.durabilityTiers'); return a[tierIdx(tier, a)]; }
  function armorCost(tier) { var a = D.v('armor.cost'); return a[tierIdx(tier, a)]; }
  function repairPerPoint(tier) { return armorCost(tier) * D.v('armor.repairPerPoint').share / armorDurability(tier); }
  function repairCost(tier, lostPoints) { return repairPerPoint(tier) * lostPoints; }

  function armorNew(tier) { return { tier: tier, left: armorDurability(tier) }; }
  function absorb(armor, damage) { var a = Math.min(armor ? armor.left : 0, damage); if (armor) armor.left -= a; return { absorbed: a, through: damage - a }; }

  var DIFF = ['easy', 'medium', 'hard'];
  function findChances(difficulty) {
    var i = DIFF.indexOf(difficulty); if (i < 0) throw new Error('unknown difficulty ' + difficulty);
    var g = D.v('find.gear'), c = { raw: D.v('find.raw')[i], ammoCache: g.ammoCache, basicArmor: g.basicArmor, midArmor: g.midArmor };
    if (difficulty === 'hard') c.topArmor = g.topArmor; return c;
  }

  function search(difficulty, rng) { var c = findChances(difficulty), out = []; Object.keys(c).forEach(function (k) { if (rng.next() < c[k]) out.push(k); }); return out; }

  function missionHours(distance) { var d = D.v('mission.days'); if (!(distance in d)) throw new Error('unknown distance ' + distance); return d[distance] * Clock.hoursPerDay(); }
  function teamSizeOk(n) { var t = D.v('mission.teamSize'); return n >= t[0] && n <= t[1]; }
  function rankIndex(name) { var i = D.v('rank.names').indexOf(name); if (i < 0) throw new Error('unknown rank ' + name); return i; }

  function rankForXp(xp) { var steps = D.v('xp.steps'), need = 0, r = 0; for (var i = 0; i < steps.length; i++) { need += steps[i]; if (xp >= need) r = i + 1; } return r; }
  function avgRank(ranks) { return Math.floor(ranks.reduce(function (a, x) { return a + x; }, 0) / ranks.length); }
  function teamBonus(ranks) { return (ranks.length - 1) * D.v('formula.teamBonus')[avgRank(ranks)]; }

  function gearMult(tier) { var g = D.v('formula.gearMult'), n = D.v('armor.durabilityTiers').length, t = Math.max(1, Math.min(n, tier || 1)); return g.min + (g.max - g.min) * (t - 1) / (n - 1); }
  function teamGearMult(tiers) { return tiers.length ? tiers.reduce(function (a, t) { return a + gearMult(t); }, 0) / tiers.length : 1; }
  function chance(ranks, difficulty, gear) {
    if (!ranks.length) throw new Error('empty team');
    var caps = D.v('formula.caps'), diff = D.v('formula.difficulty');
    if (!(difficulty in diff)) throw new Error('unknown difficulty ' + difficulty);
    var base = D.v('formula.rankBase')[avgRank(ranks)];
    var c = (base + teamBonus(ranks) + diff[difficulty]) * (gear == null ? 1 : gear);
    return Math.max(caps.floor, Math.min(caps[difficulty], c));
  }

  function hurtOnFailure(ranks, rng) { if (D.v('mission.tieBreak') !== 'seededCoinFlip') throw new Error('mission.tieBreak: only the seeded coin flip is built'); var low = Math.min.apply(null, ranks), tied = []; ranks.forEach(function (r, i) { if (r === low) tied.push(i); }); return tied[rng.int(tied.length)]; }
  function resolve(ranks, difficulty, rng, gear) { var p = chance(ranks, difficulty, gear), roll = rng.next() * D.v('engine.percent'), ok = roll < p; return { chance: p, roll: roll, success: ok, hurt: ok ? null : hurtOnFailure(ranks, rng) }; }

  function breachSkill(b, k) { var s = D.v('civilian.breachSkill'); return s.max * (1 - Math.exp(-b / k)); }
  function breachK(rng) { var k = D.v('civilian.breachSkill').k; return k[0] + rng.next() * (k[1] - k[0]); }

  function civilianMay(weapon) { var c = D.v('civilian.weapons'); return c.melee.indexOf(weapon) >= 0 || c.guns.indexOf(weapon) >= 0; }
  function backpackSlots() { return D.v('backpack.slots'); }
  function loadoutSlots() { return D.v('loadout.slots').slice(); }
  function loadoutKinds() { return D.v('quartermaster.loadoutKinds').slice(); }
  function loadoutKindOk(kind) { return D.v('quartermaster.loadoutKinds').indexOf(kind) >= 0; }

  function kit() { var k = D.v('kit.counts'), ty = D.v('kit.gunTypes'), out = {}; Object.keys(k).forEach(function (name) { out[ty[name]] = k[name]; }); return out; }
  function takeFromKit(k, kind) { if (!(k[kind] > 0)) return false; k[kind]--; return true; }
  return { ammoCost: ammoCost, armorDurability: armorDurability, armorCost: armorCost, repairPerPoint: repairPerPoint, repairCost: repairCost, armorNew: armorNew, absorb: absorb,
    findChances: findChances, search: search, missionHours: missionHours, teamSizeOk: teamSizeOk, rankIndex: rankIndex, rankForXp: rankForXp, avgRank: avgRank, teamBonus: teamBonus,
    gearMult: gearMult, teamGearMult: teamGearMult, chance: chance, hurtOnFailure: hurtOnFailure, resolve: resolve, breachSkill: breachSkill, breachK: breachK, civilianMay: civilianMay, backpackSlots: backpackSlots,
    loadoutSlots: loadoutSlots, loadoutKinds: loadoutKinds, loadoutKindOk: loadoutKindOk, kit: kit, takeFromKit: takeFromKit };
});

