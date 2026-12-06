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

  function isTier(tier) { return typeof tier === 'string' && Object.prototype.hasOwnProperty.call(D.v('ration.tiers'), tier); }

  function tierOf(p) { return isTier(p && p.ration) ? p.ration : 'full'; }
  function rationAmount(tier) { var t = D.v('ration.tiers'); if (!isTier(tier)) throw new Error('unknown ration tier ' + tier); return t[tier] * D.v('food.eatPerPersonDay'); }

  function eat(stock, people) {
    var need = 0; people.forEach(function (p) { need += rationAmount(tierOf(p)); });
    var eaten = Math.min(stock, need);
    return { stock: stock - eaten, eaten: eaten, need: need, short: need - eaten };
  }
  function startStock() { return D.v('food.startStock'); }

  function HR() { return D.v('hunger.rules'); }
  function hungerInit(p) { p.hunger = HR().start; p.lastMealDay = -1; p.hungryDays = 0; p.hungerLowHours = 0; p.mealDay = -1; p.mealEaten = 0; return p; }

  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function hungerEnsure(p) {
    p.hunger = fin(p.hunger) ? Math.max(0, Math.min(HR().max, p.hunger)) : HR().start;
    if (!fin(p.lastMealDay)) p.lastMealDay = -1; if (!fin(p.hungryDays) || p.hungryDays < 0) p.hungryDays = 0; if (!fin(p.hungerLowHours) || p.hungerLowHours < 0) p.hungerLowHours = 0;

    if (!fin(p.mealDay)) p.mealDay = -1; if (!fin(p.mealEaten) || p.mealEaten < 0) p.mealEaten = 0; p.mealEaten = Math.min(p.mealEaten, rationAmount(tierOf(p)));
    if (p.hungryDays > hungerDeathCount()) p.hungryDays = hungerDeathCount(); if (p.hungerBase != null && (!fin(p.hungerBase) || p.hungerBase < 0 || p.hungerBase > HR().max)) p.hungerBase = fin(p.hungerBase) ? Math.max(0, Math.min(HR().max, p.hungerBase)) : p.hunger; return p;
  }

  var deathCount = null;
  function hungerDeathCount() {
    if (deathCount != null) return deathCount; var best = 0;
    var tiers = D.v('ration.tiers'), shorts = [HR().max / HR().max]; Object.keys(tiers).forEach(function (k) { if (tiers[k] < 1) shorts.push(1 - tiers[k]); });
    shorts.forEach(function (d) { var n = 0, hp = D.v('health.max'), guard = 0, lim = hp * hp; while (hp > 0 && guard++ < lim) { n += Math.pow(d, HR().countExp); if (n >= HR().effectsFromDay) hp -= hungerEffect(n, d).health; } best = Math.max(best, Math.ceil(n)); });
    return (deathCount = best);
  }
  function hungerDrop(p) { p.hunger = Math.max(0, p.hunger - HR().dropPerHour); if (fin(p.hungerBase)) p.hungerBase = Math.max(0, p.hungerBase - HR().dropPerHour); return p.hunger; }
  function rationShare(tier) { var t = D.v('ration.tiers'); if (!isTier(tier)) throw new Error('unknown ration tier ' + tier); return t[tier]; }

  function rationRestore(tier) { return Math.min(HR().max, Math.round(rationShare(tier) * HR().max)); }
  function wantsFood(p, day) { return p.alive !== false && p.hunger <= HR().eatAtOrBelow && p.lastMealDay !== day; }

  function meal(stock, p, day) {

    var tier = tierOf(p), need = rationAmount(tier), had = p.mealDay === day ? Math.min(need, p.mealEaten || 0) : 0, room = need - had, cost = Math.min(stock, room), share = need > 0 ? (had + cost) / need : 0, from = p.hunger;
    if (!(cost > 0)) return { ate: false, cost: 0, need: need, short: room, stock: stock, hunger: p.hunger, tier: tier, from: from };

    if (!(had > 0) || !fin(p.hungerBase)) p.hungerBase = p.hunger;
    p.hunger = Math.min(HR().max, Math.max(p.hunger, p.hungerBase, Math.round(rationRestore(tier) * share)));
    var whole = stock >= room; p.mealDay = day; p.mealEaten = whole ? need : had + cost; if (whole) p.lastMealDay = day;
    return { ate: true, whole: whole, cost: cost, need: need, short: room - cost, stock: stock - cost, hunger: p.hunger, tier: tier, from: from };
  }

  function hungerEffect(n, d) {
    var h = HR(), x = Math.floor(n) - h.effectsFromDay, dd = d == null ? 1 : Math.max(0, Math.min(1, d)), k = Math.pow(dd, h.effectDeficitExp);
    return { days: Math.floor(n), deficit: dd, health: (h.healthLoss.base + h.healthLoss.perExtraDay * x) * k, break: Math.min(h.breakLoss.maxPerDay, (h.breakLoss.base + h.breakLoss.perExtraDay * x) * k),
      morale: Math.round(Math.min(h.moraleLoss.maxPerDay, h.moraleLoss.base + h.moraleLoss.perExtraDay * x) * k) };
  }

  function hungerTyranny(n) { var h = HR(), x = Math.floor(n) - h.effectsFromDay; return x < 0 ? 0 : h.tyrannySteps.base + Math.floor(x / h.tyrannySteps.extraStepEveryDays); }

  function hungerHourEnd(p) { if (p.hunger <= HR().hungryDayAtOrBelow) p.hungerLowHours += 1; return p.hungerLowHours; }

  function dayShare(p, day) { var full = rationAmount('full'); return p.mealDay === day && full > 0 ? (p.mealEaten || 0) / full : 0; }

  function hungerDayEnd(p, day) {
    var h = HR(), ate = dayShare(p, day), counted = p.hungerLowHours > 0 || ate > 0, d = Math.max(0, Math.min(1, 1 - ate)), short = counted && d > D.v('engine.epsilon'); p.hungerLowHours = 0;
    if (h.countRule !== 'shortfall') throw new Error('hunger.rules.countRule: only the shortfall count (DL r2) is built');
    if (short) p.hungryDays += Math.pow(d, h.countExp); else if (counted) p.hungryDays = Math.max(0, p.hungryDays - h.fedDayRelief);
    return { hungry: short, counted: counted, deficit: counted ? d : 0, effect: short && p.hungryDays >= h.effectsFromDay ? hungerEffect(p.hungryDays, d) : null };
  }

  function workMult(p, other) {
    var o = other == null ? 1 : other, h = HR();
    return p.hunger <= h.hungryDayAtOrBelow ? Math.min(h.hungryWork, o * h.hungryWork) : o;
  }

  function roomFor(kind, types) { var order = kind === 'sleep' ? HR().bedRoomOrder : HR().foodRoomOrder; for (var i = 0; i < order.length; i++) if (types.indexOf(order[i]) >= 0) return order[i]; return null; }
  return { hungerDeathCount: hungerDeathCount, dayShare: dayShare, isTier: isTier, tierOf: tierOf, hungerInit: hungerInit, hungerEnsure: hungerEnsure, hungerDrop: hungerDrop, rationRestore: rationRestore, wantsFood: wantsFood, meal: meal, hungerEffect: hungerEffect, hungerTyranny: hungerTyranny, hungerHourEnd: hungerHourEnd, hungerDayEnd: hungerDayEnd, workMult: workMult, roomFor: roomFor, hungerRules: HR, perFarmerDay: perFarmerDay, dayHarvest: dayHarvest, splitSeed: splitSeed, rationAmount: rationAmount, eat: eat, startStock: startStock };
});

