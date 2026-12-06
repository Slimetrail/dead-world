(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DWData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var T = {};
  var ACTIVE_STATUS = { LOCKED: 1, TP: 1, EXISTING: 1, ENGINE: 1, 'design-DECISION': 1, 'ANSWERED-design': 1, 'RULED-PART': 1, 'GB-PICK': 1 };
  var EVM2 = 'design-DECISION: tunable, changeable by the designer';
  var EVT = 'design-DECISION: tunable, changeable by the designer';
  var GBP = 'Game Builder pick, tunable, changeable by the designer';
  function add(key, v, status, src, sec, extra) {
    if (T[key]) throw new Error('duplicate data-table key ' + key);
    var e = { key: key, v: v, status: status, src: src, sec: sec, row: key, active: !!ACTIVE_STATUS[status], inert: !ACTIVE_STATUS[status] };
    if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; });
    T[key] = e;
  }

  add('clock.gameMinPerRealSec', 1, 'LOCKED', 'SIM L22; B501 L3', 1);
  add('clock.tickRealMs', 100, 'ENGINE', 'SIM L23', 1, { row: 'clock.tickRealMs' });
  add('shift.perDay', 3, 'LOCKED', 'DD L37, L403', 1);
  add('shift.gameHours', 8, 'LOCKED', 'DD L37, L403', 1);
  add('week.days', 7, 'LOCKED', 'DD L37, L406', 1);
  add('overdraw.repickGameHours', 1, 'LOCKED', 'DD L175', 1);

  add('staff.loneWorkerSpeed', 0.5, 'LOCKED', 'DD L28, L421', 2);
  add('staff.slotPerUpgrade', 1, 'LOCKED', 'DD L376', 2);
  add('staff.slotCap', 5, 'LOCKED', 'DD L376', 2);
  add('start.people', 10, 'LOCKED', 'DD L35', 2);
  add('start.assigned', 0, 'LOCKED', 'DD L35; PP L260', 2);
  [['powerPlant', 2, 'DD L40'], ['hydroponics', 2, 'DD L41, L421'], ['engineering', 2, 'DD L42'], ['armory', 2, 'DD L43'], ['fabrication', 1, 'DD L44'],
   ['medical', 1, 'DD L490'], ['quartermaster', 1, 'DD L46, L200'], ['livestock', 3, 'DD L47'], ['entrance', 2, 'DD L48, L202'], ['prison', 2, 'DD L49'],
   ['biochemistry', 3, 'DD L50'], ['cafeteria', 5, 'DD L51'], ['training', 3, 'DD L52, L292 (1 veteran + 2 trainees)'], ['torture', 1, 'DD L54, L80'],
   ['commandCenter', 0, 'DD L53-54'], ['barracks', 0, 'DD L53-54'], ['storage', 0, 'DD L53-54'], ['stairs', 0, 'DD L53-54'], ['dormitory', 0, 'DD L53-54']]
    .forEach(function (s) { add('slots.' + s[0], s[1], 'LOCKED', s[2], 2, { row: s[0] === 'commandCenter' || s[0] === 'barracks' || s[0] === 'storage' || s[0] === 'stairs' || s[0] === 'dormitory' ? 'slots.commandCenter / barracks / storage / stairs / dormitory' : 'slots.' + s[0] }); });
  add('slots.maintenancePerFloorShift', 1, 'LOCKED', 'DD L594, L598, L608', 2);

  add('slots.recRoom', 0, 'PROPOSED', 'none ruled; closest comparable room = dormitory (DD L54, L75: 0 workers); PP L1264 says rec room slots not given', 2, { row: 'slots.recRoom', label: 'PROPOSED by Game Builder 2026-12-04 (rec room panel crash fix)', newRow: true });

  add('plant.perWorkerByTier', [10, 20, 30], 'LOCKED', 'DD L171, L412', 3, { row: 'plant.perWorker by tier' });
  add('plant.selfDraw', 0, 'LOCKED', 'DD L412', 3);
  add('plant.startLevel', 20, 'LOCKED', 'DD L171; PP L178', 3, { note: 'DERIVED from perWorker x 2 workers; kept as a check value, not read by the engine' });
  add('draw.commandCenter', 0, 'LOCKED', 'DD L53, L174, L415', 3);
  add('draw.barracks', 3, 'LOCKED', 'DD L53, L74', 3);
  add('draw.hydroponics', { perWorker: 3, idle: 1 }, 'LOCKED', 'DD L41, L173, L424', 3);
  add('draw.engineering', { base: 2, perWorker: 1 }, 'LOCKED', 'DD L42', 3);
  add('draw.fabrication', { base: 2, perWorker: 1 }, 'LOCKED', 'DD L44', 3);
  add('draw.medical', 2, 'LOCKED', 'DD L409', 3);
  add('draw.armory', { base: 2, perWorker: 1 }, 'LOCKED', 'DD L409', 3);
  add('draw.quartermaster', 1, 'LOCKED', 'DD L409', 3);
  add('draw.livestock', 1, 'LOCKED', 'DD L409', 3);
  add('draw.torture', 2, 'LOCKED', 'DD L409', 3);
  add('draw.biochemistry', 4, 'LOCKED', 'DD L50', 3);
  add('draw.cafeteria', 10, 'LOCKED', 'DD L51, L466', 3, { note: 'only on staffed shifts' });
  add('draw.training', 2, 'LOCKED', 'DD L52, L472', 3, { note: 'only while trainees are in it' });
  add('draw.recRoomByTier', [2, 4, 8], 'LOCKED', 'DD L76', 3, { row: 'draw.recRoom by tier' });
  add('draw.zeroRooms', 0, 'LOCKED', 'DD L49, L54', 3, { row: 'draw.storage / stairs / dormitory / prison', note: 'storage, stairs, dormitory, prison' });
  add('draw.entranceTier1', 0, 'LOCKED', 'DD L202', 3, { row: 'draw.entrance tier1' });
  add('draw.entranceTier2Items', { alarm: 1, floodlights: 2, electricFloorTrap: 2, electricFence: 2 }, 'LOCKED', 'DD L433, L442', 3, { row: 'draw.entrance tier2 items', tier: 2 });
  add('draw.entranceTier3Items', { lightTurret: 3, heavyTurret: 4, flameTurret: 4 }, 'LOCKED', 'DD L442', 3, { row: 'draw.entrance tier3 items', tier: 3 });
  add('draw.securityDoor', 1, 'LOCKED', 'DD L54', 3, { note: 'one per upgraded military room (the door logic is in rules-rooms.js and rules-actions.js)' });
  add('draw.maintenance', 0, 'ANSWERED-design', 'DD L173, L550', 3);
  add('power.emptyRoom', 0, 'LOCKED', 'DD L30, L173, L177', 3);
  add('power.brownoutThreshold', 'OPEN: where brownout turns to blackout, as a fraction of demand', 'OPEN', 'not on file', 3, { row: 'power.brownoutThreshold / blackoutThreshold', sec: 16 });
  add('power.blackoutThreshold', 'OPEN (same row)', 'OPEN', 'not on file', 3, { row: 'power.brownoutThreshold / blackoutThreshold', sec: 16 });

  add('food.farmerWeek', 35, 'LOCKED', 'DD L156', 4, { note: 'person-days a week for 1 farmer on 1 shift a day, 7 days' });
  add('food.eatPerPersonDay', 1, 'LOCKED', 'DD L159', 4);
  add('food.startStock', 52.5, 'LOCKED', 'DD L161', 4);
  add('hydro.extraShiftSpeed', 0.5, 'LOCKED', 'DD L418', 4, { note: '+50% for each extra shift (2 = 1.5x, 3 = 2x)' });
  add('ration.tiers', { double: 2, full: 1, threeQuarter: 0.75, half: 0.5, quarter: 0.25 }, 'LOCKED', 'DD L162, L200', 4);
  add('seed.default', 0.25, 'TP', 'DD L157, L159', 4, { note: 'team proposal default; the player may eat the seed' });
  add('food.harvestTiming', 'oneSeventhPerDay', 'design-DECISION', 'DD L156 (35 person-days a week per farmer); design verdict B4', 4, { row: 'food.farmerWeek', docDiff: 'a timing row split off the draft farmerWeek row (r2 DERIVED); r3: design-DECISION', note: 'design-DECISION: tunable, changeable by the designer. Each day brings 1/7 of the weekly food; the weekly total is exact (35 per farmer, 70 for two).' });
  add('seed.replantCost', 'OPEN: half of the first take is the example only (DD L157, L550 example)', 'OPEN', 'DD L157', 4);

  add('break.startByTrait', { Brave: 90, Greedy: 80, Compassionate: 75, Cowardly: 60 }, 'LOCKED', 'DD L596, L310', 5, { row: 'break.startByTrait (starting score = ceiling)', note: 'starting score = ceiling (M-750416 N1)' });
  add('break.softFail', 25, 'LOCKED', 'DD L310', 5);
  add('break.hardFail', 15, 'LOCKED', 'DD L310', 5);
  add('break.failEffectsByTrait', 'OPEN: DD L310 says soft fail = sabotage or stop working, hard fail = sabotage or leave "by trait" (unarmed civilians); which trait does which is not on file. Q-R3b', 'OPEN', 'DD L310', 5, { row: 'break.softFail', docDiff: 'new OPEN row: which trait does what is not on file', label: 'INERT: placeholder = the fail is recorded as an event only', note: 'neutral placeholder: no effect is applied' });
  add('break.riotTrigger', 5, 'LOCKED', 'DD L612; DD L610', 5, { note: '5 or more armed people at or below the hardFail line' });
  add('break.riotSameMoment', true, 'design-DECISION', 'design-REVIEW-r2d section 8; DD L612', 5, { note: "design-DECISION: tunable, changeable by the designer. design decision, not the designer words." });
  add('break.armedMeans', 'holding any weapon', 'LOCKED', 'DD L616', 5, { row: 'break.riotTrigger', note: 'the designer M-750429' });
  add('break.armedUnderFive', 'same as everyone else: sabotage or leave by trait (DD L310 wording)', 'OPEN', 'DD L310, L110, L274', 5, { note: 'Q79 placeholder, INERT: the engine logs a note and changes nothing' });
  add('break.refillAmounts', 'OPEN per trait', 'OPEN', 'DD L307', 5);
  add('tired.perWorkShift', 10, 'LOCKED', 'DD L137, L403', 5);
  add('tired.perRestShift', -20, 'LOCKED', 'DD L137, L403', 5);
  add('tired.oneShiftDay', -30, 'LOCKED', 'DD L137, L403', 5);
  add('tired.dayOff', -60, 'LOCKED', 'DD L137, L400', 5);

  add('tired.range', [0, 90], 'design-DECISION', 'DD L137 (0 to 90); design-REVIEW-m1-r5 L74 (G7)', 5, { docDiff: 'M2 S1: OPEN -> design-DECISION', note: EVM2 + '. The meter never goes below 0 or above 90.' });
  add('tired.passOutAfter', 9, 'design-DECISION', 'DD L137 (9 straight work shifts, three triple days, 72 hours = pass-out); design-REVIEW-m1-r5 L74 (G7)', 5, { docDiff: 'M2 S1: OPEN -> design-DECISION', note: EVM2 + '. From 0 this is exactly the shifts it takes to reach the top (90 / 10).' });
  add('tired.afterPassOut', { restShifts: 1, returnTo: 70 }, 'design-DECISION', 'DD L137 (a pass-out rests one shift and returns to 70, not 0); design-REVIEW-m1-r5 L74 (G7)', 5, { docDiff: 'M2 S1: OPEN -> design-DECISION', note: EVM2 + '. The rest shift is forced, even if the person is scheduled.' });
  add('tired.passOutTrigger', 'reachTop', 'GB-PICK', 'DD L137; plan m2-plan-r1 QUESTIONS M2-Q4 option A; the designer rule (build M2 from Game Builder\'s own picks)', 5, { newRow: 'new M2 row (M2-Q4)', note: GBP + '. A person passes out at the end of the work shift that takes the meter to the top (90). From 0 that is the same as 9 straight work shifts.' });

  add('health.max', 100, 'LOCKED', 'DD L319', 6);
  add('wound.amounts', { scratch: 5, melee: 10, deepCut: 20, acid: 25, gunshot: 30, crush: 40, bite: 15 }, 'LOCKED', 'DD L319', 6, { row: 'wound.scratch / melee / deepCut / acid / gunshot / crush / bite', note: 'acid is 25 plus 5 a day (acidPerDay)' });
  add('wound.acidPerDay', 5, 'LOCKED', 'DD L319', 6, { row: 'wound.scratch / melee / deepCut / acid / gunshot / crush / bite' });
  add('health.woundedAt', 50, 'LOCKED', 'DD L319', 6, { note: 'wounded at 50 or below' });
  add('medical.healPerDay', 10, 'LOCKED', 'DD L319', 6, { note: 'medical heals 10 a day to a patient in a medical bed; no health threshold' });
  add('medical.healWho', 'patientsInMedicalBed', 'design-DECISION', 'DD L319 ("medical heals 10/day"); design verdict B1', 6, { row: 'medical.healPerDay', docDiff: 'a new row split off the draft healPerDay row (r2); r3: design-DECISION, replaces the OPEN placeholder', note: 'design-DECISION: tunable, changeable by the designer. A person assigned to a medical bed (a patient) is healed 10 a day, whatever their health. Everyone else is not.' });
  add('bite.clockDays', 2, 'LOCKED', 'DD L194, L319', 6);
  add('bite.turnChances', [0.2, 0.5, 0.75], 'LOCKED', 'DD L194', 6);
  add('disease.perShiftChance', 'q = R0 / (3 x D x M) x (1 + grime/100), capped at 1; D and M not set', 'OPEN', 'DD L325', 6, { row: 'disease.perShiftChance', note: 'INERT (off) until Q67' });

  add('grime.range', [0, 100], 'LOCKED', 'DD L550', 7);
  add('grime.gainPerPersonShift', 1, 'LOCKED', 'DD L550', 7);
  add('grime.heavyUseMult', 1.5, 'LOCKED', 'DD L550', 7);
  add('grime.heavyUseRooms', ['dormitory', 'cafeteria', 'medical', 'barracks', 'powerPlant'], 'LOCKED', 'DD L550', 7, { row: 'grime.heavyUseMult' });
  add('grime.cleanPerMaintShift', 15, 'LOCKED', 'DD L608; DD L550; DD L594', 7, { note: 'the designer M-750422' });
  add('grime.orderInShift', 'netThenClamp', 'design-DECISION', 'DD L550 (a dorm with 10 sleepers gains 15 and needs 1 maintenance worker every shift to hold steady); design verdict B2', 7, { row: 'grime.cleanPerMaintShift', docDiff: 'new row (r2 OPEN placeholder); r3: design-DECISION', note: 'design-DECISION: tunable, changeable by the designer. Inside a shift the gain and the clean are netted and the result is clamped to 0..100 once (net, then clamp).' });
  add('grime.artStates', { clean: [0, 33], worn: [34, 66], filthy: [67, 100] }, 'LOCKED', 'DD L550', 7);
  add('grime.stairsStorage', 'OPEN: amount and what counts as passing not on file (Q63)', 'RULED-PART', 'DD L594', 7, { active: false, inert: true, note: 'the rule (they gain grime) is ruled; the amount is OPEN, so effect 0' });

  add('build.cost.starterRooms', 0, 'LOCKED', 'DD L304', 8, { row: 'build.cost starter 10 rooms' });
  add('build.cost.prison', 30, 'LOCKED', 'DD L304', 8, { row: 'build.cost prison / quartermaster / dormitory / rec' });
  add('build.cost.quartermaster', 30, 'LOCKED', 'DD L304', 8, { row: 'build.cost prison / quartermaster / dormitory / rec' });
  add('build.cost.dormitory', 30, 'LOCKED', 'DD L304', 8, { row: 'build.cost prison / quartermaster / dormitory / rec' });
  add('build.cost.recRoom', 30, 'LOCKED', 'DD L304', 8, { row: 'build.cost prison / quartermaster / dormitory / rec' });
  add('build.cost.training', 40, 'LOCKED', 'DD L304', 8, { row: 'build.cost training / fabrication' });
  add('build.cost.fabrication', 40, 'LOCKED', 'DD L304', 8, { row: 'build.cost training / fabrication' });
  add('build.cost.biochemistry', 50, 'LOCKED', 'DD L304', 8, { row: 'build.cost biochemistry' });
  add('build.cost.torture', 45, 'LOCKED', 'DD L304', 8, { row: 'build.cost torture' });
  add('build.cost.cafeteria', 60, 'LOCKED', 'DD L304', 8, { row: 'build.cost cafeteria / livestock' });
  add('build.cost.livestock', 60, 'LOCKED', 'DD L304', 8, { row: 'build.cost cafeteria / livestock' });
  add('room.buildDaysMax', 4, 'LOCKED', 'DD L614, L616', 8, { note: 'in-game days; covers rooms and upgrades such as doors' });
  add('destroy.refundPct', 'OPEN: no percent ruled (Q58)', 'OPEN', 'M-750414 Q21', 8, { row: 'destroy.refundPct' });

  add('storage.capacity', [200, 400, 600], 'LOCKED', 'DD L487', 8);
  add('storage.lossNoGuardPerDay', 0.05, 'LOCKED', 'DD L487', 8);

  add('placeholder.build.workerHours', 32, 'PROPOSED', 'Game Math round 1 part 2 fix 4 (DESIGN): worker-hours one room or upgrade build needs (8 a day for the 4 day cap); // PLACEHOLDER: for Game Math and Dynamics Lead', 8, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('placeholder.grime.cleanRoomsFull', 3, 'PROPOSED', 'Game Math round 1 part 2 fix 8 (DESIGN): one cleaner cleans the full grime.cleanPerMaintShift in this many rooms of a floor, less in more rooms (15 x min(1, 3 / rooms)); // PLACEHOLDER: for Game Math and Dynamics Lead', 7, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('seed.presets', [0, 0.25, 0.5, 0.75, 1], 'LOCKED', 'DD L364, L424', 4);
  add('mission.gate.plantWorkersNeeded', 1, 'LOCKED', 'DD L36; PP L764', 12, { row: 'start.emptyRestriction', note: 'one plant worker on the shift counts as online for missions; 10 power is enough, 20 is not needed' });
  add('mission.teamSize', [1, 4], 'LOCKED', 'DD L289 (draft section 9)', 9, { note: 'min and max; read by the later mission milestone' });

  var EVE_WP = "design working proposal (reading A), changeable by the designer; INERT: doors are not built in M1";
  add('securityDoor.cost.build.prison', 30, 'PROPOSED', 'DD L304 (reading A: the room\'s own build cost)', 13, { row: 'securityDoor.cost.build', label: EVE_WP });
  add('securityDoor.cost.build.biochemistry', 50, 'PROPOSED', 'DD L304 (reading A)', 13, { row: 'securityDoor.cost.build', label: EVE_WP });
  add('securityDoor.cost.build.torture', 45, 'PROPOSED', 'DD L304 (reading A)', 13, { row: 'securityDoor.cost.build', label: EVE_WP });
  add('securityDoor.cost.build.armory', 0, 'PROPOSED', 'DD L304 (starter room, cost 0 under both readings)', 13, { row: 'securityDoor.cost.build', label: EVE_WP });
  add('securityDoor.time.research', 1, 'PROPOSED', 'DD L436 (analogy)', 13, { row: 'securityDoor.time.research', label: 'proposal, INERT; in-game days; outside the 4-day cap' });
  add('securityDoor.time.build', 1, 'PROPOSED', 'DD L436 (analogy)', 13, { row: 'securityDoor.time.build', label: 'proposal, INERT; in-game days; at most room.buildDaysMax' });
  add('securityDoor.cost.research', 0, 'PROPOSED', 'DD L370', 13, { row: 'securityDoor.cost.research', label: 'proposal, INERT' });

  add('placeholder.Q76.doorAccess', 'DD L135 list: people assigned to biochemistry, prison, armory, quartermaster, torture room or any security detail', 'OPEN', 'DD L135', 13, { row: 'securityDoor.access', label: 'Q76 placeholder, INERT: no pass check is built' });
  add('placeholder.Q77.testZombieDoor', 'any one of the four doors (DD L478 "with a security door, no cost")', 'OPEN', 'DD L478', 13, { row: 'prisoner.toZombie', label: 'Q77 placeholder, INERT: no door is counted, the cost applies' });
  add('placeholder.Q78.soldiersCountAsArmed', 'no: soldiers are a hidden count (DD L74); armed means holding any weapon (DD L616)', 'OPEN', 'DD L74, L616', 5, { row: 'break.armedUnderFive', label: 'Q78 placeholder, INERT: soldiers are not people records, so none are counted' });
  add('placeholder.Q79.armedUnderFive', 'same as everyone else: sabotage or leave by trait (DD L310 wording)', 'OPEN', 'DD L310', 5, { row: 'break.armedUnderFive', label: 'Q79 placeholder, INERT: logs a note, changes nothing' });
  add('prisoner.toZombieCost', { baseMorale: -2, tyrannyStep: 1 }, 'RULED-PART', 'DD L478', 13, { row: 'prisoner.toZombie', note: 'with NO door built: always applies (doors are not built in M1)' });

  add("engine.percent", 100, "ENGINE", "engine: percent to probability", 9);
  add("engine.salt.names", 7919, "ENGINE", "engine: separate random stream for generated names, so names never change the sim stream", 16);
  add("engine.salt.tribunal", 104729, "ENGINE", "engine: separate random stream for choosing judges", 13);
  add("engine.salt.exile", 1299709, "ENGINE", "engine: separate random stream for exile and raider dice", 5);
  add("engine.saveVersion", 3, "ENGINE", "engine: save format version: v3 = full-state SNAPSHOT; v2 = the r2 act-replay save (migrated); v1 saves are never loaded", 16);
  add("engine.saveReplayVersion", 2, "ENGINE", "engine: the r2 act-replay save format; it is migrated to a snapshot by replaying its acts", 16);
  add("engine.epsilon", 1e-9, "ENGINE", "engine: floating point tolerance when a share of an hour is added up", 2);
  add("engine.msPerHour", 3600000, "ENGINE", "engine: unit conversion (real milliseconds per real hour)", 5);
  add("pop.dormResearch", 25, "LOCKED", "DD L62", 2);
  add("pop.tier2", 75, "LOCKED", "DD L59", 2);
  add("pop.tier3", 125, "LOCKED", "DD L63", 2);
  add("research.concurrentMax", 2, "LOCKED", "DD L33, L149", 2);
  add("research.oneEngineerSpeed", 0.5, "LOCKED", "DD L149", 2, {"note":"0 engineers stops engineering research only (DD L149)"});
  add("research.newDesignCostMult", 2, "LOCKED", "DD L370", 12);
  add("research.freeItems", ["startingKit","basicMelee"], "LOCKED", "DD L370", 12);
  add("research.timePerItem", "OPEN: \"research mostly costs time\"; no number", "OPEN", "DD L370", 12, {"label":"INERT: a research with no ruled time never finishes unless the caller names hours"});
  add("research.dormitoryCostTime", "OPEN: cost and time of dormitory research", "OPEN", "DD L259 (open item 17)", 12, {"label":"INERT"});
  add("craft.slotsAtMax", 2, "LOCKED", "DD L33", 12, {"row":"armory.craftSlots / fabrication.craftSlots"});
  add('morale.capByTrait', { Brave: 90, Greedy: 80, Compassionate: 75, Cowardly: 60 }, 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (M2-Q5): trait caps Brave 90, Greedy 80, Compassionate 75, Cowardly 60; drop rules DD L388, L391, L394', 5, { row: 'morale.capByTrait', docDiff: 'M2 S10: OPEN -> LOCKED' });
  add("morale.capDropThreshold", 0.3, "LOCKED", "DD L388, L391", 5, {"note":"as a fraction of the cap"});
  add("morale.capDropPoints", 5, "LOCKED", "DD L391", 5);
  add("morale.scared", {"below":0.3,"outputMult":1.25}, "LOCKED", "DD L394", 5, {"note":"below 30% of cap, output +25%"});
  add("morale.superHappy", {"above":0.9,"outputMult":0.75,"eatMult":2}, "LOCKED", "DD L394", 5, {"note":"above 90% of cap, output -25%, eats twice as much"});
  add("morale.visitStackFadeDays", 3, "LOCKED", "DD L397", 5);
  add("morale.roomMods", {"barracks":3,"medical":1,"prison":-2,"biochemistry":-3,"torture":-5,"recRoom":[2,3,4]}, "LOCKED", "DD L76, L122-123", 5, {"note":"rec room by tier"});
  add("morale.dormBed", 1, "LOCKED", "DD L469", 5, {"note":"full rest, +1 a day"});
  add("morale.cafeteria", 1, "LOCKED", "DD L466", 5, {"note":"+1 a day"});
  add("morale.mixingPenalty", "OPEN: abs(strongest positive - strongest negative) is the draft wording; DD L120 says only \"mixing penalty\"", "OPEN", "DD L120; B501 L38 †", 5, {"label":"INERT: placeholder = 0 (no penalty)"});
  add("morale.barracksOverflow", -1, "LOCKED", "DD L460", 5, {"note":"half rest, -1 morale a day"});
  add("tyranny.recRoom", [-1,-1,-2], "LOCKED", "DD L76", 5, {"note":"tyranny steps by tier"});
  add("tyranny.scale", "OPEN: the scale, the starting point and the step size are not on file; tyranny is kept as a whole number of steps from 0 (Q-R5)", "OPEN", "DD L132, L385", 5, {"row":"tyranny.scale / start / step sizes","label":"INERT as a scale; the step COUNT is kept"});
  add("tyranny.judgeOverruled", {"stepsPerJudge":1,"skipCountsAsOverruling":"OPEN"}, "RULED-PART", "DD L132; DD L257 item 15", 12, {"note":"1 step per judge overruled; whether skipping the judges counts is OPEN, so it counts as 0"});
  add("tyranny.movers", "RULED-PART: death verdicts, torture room, killing spike it; exile less; shooting rioters most; self-exile no cost; calm days decay it. Amounts OPEN: events only", "RULED-PART", "DD L132; DD L469 (cafeteria lowers: see note)", 12, {"label":"INERT amounts; the step counter changes only where an amount is ruled"});
  add("tyranny.shiftWorkload", "RULED-PART: 1 shift a day nudges toward benevolent, 2 neutral, 3 raises it; amounts OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amounts"});
  add("tyranny.dayOff", "a full day off nudges toward benevolent by the same as a 1-shift day (amount OPEN)", "LOCKED", "DD L400", 12, {"label":"INERT amount","docDiff":"draft says LOCKED; the amount is not on file so no step moves"});
  add("tyranny.passOut", "RULED-PART: each pass-out raises base tyranny; amount OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amount"});
  add("tyranny.unarmedProductivity", "OPEN (amount)", "OPEN", "DD L358", 12, {"label":"INERT"});
  add("tyranny.benevolenceEffects", "OPEN (amounts)", "OPEN", "DD L358", 12, {"label":"INERT"});
  add("tired.passOutMoraleCost", "RULED-PART: each pass-out lowers that person's morale; amount OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amount"});
  add("tired.tripleShiftCost", "RULED-PART: triple shifts cost morale and health; amounts OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amounts"});
  add("tired.productionPenalty", "RULED-PART: tired lowers production; amount OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amount"});
  add("health.sickChance", "RULED-PART: low health makes sickness more likely; amount OPEN", "RULED-PART", "DD L137", 12, {"label":"INERT amount"});
  add("visit.stackWipe", true, "LOCKED", "DD L397", 12, {"note":"a bad event (death, punishment, hunger) wipes all a person's visit stacks at once"});
  add("visit.stackCap", "the current morale cap", "LOCKED", "DD L388", 12, {"note":"the cap itself is OPEN (morale.capByTrait): a stack is cut to the cap passed in"});
  add("tribunal.verdicts", ["imprisoned","exile","kill","letgo"], "RULED-PART", "DD L598, L606, L608; DD L448; DD L132 (death verdicts raise tyranny); DD L139 (exile)", 13, {"note":"only the effect of letgo is ruled; the other three are recorded as events (effects OPEN)"});
  add("tribunal.moraleByVerdict", {"agree":0,"split":-1,"against":-2}, "LOCKED", "DD L445 (rule)", 13, {"note":"base-wide morale: player agrees with the judges 0, judges split -1, player goes against the judges -2"});
  add("tribunal.skipJudgesCost", -4, "RULED-PART", "DD L448 (rule)", 13, {"note":"base morale for skipping the judges once tribunal research is done; before research there is no cost"});
  add("tribunal.judgeCount", 2, "LOCKED", "DD L598; DD L79, L445", 13, {"note":"two judges plus the player as the third judge (M-750417)"});
  add("tribunal.judgesOnCall", true, "LOCKED", "DD L451 (rule)", 13, {"note":"judges keep their jobs, step away only for a trial, chosen at random from the population pool"});
  add("tribunal.researchUnlock", "afterFirstSabotage", "ANSWERED-design", "DD L79; DD L257", 13, {"note":"cost and time OPEN: research never completes unless the caller names hours"});
  add("prison.unlock", "afterFirstSabotage", "LOCKED", "DD L590; DD L61, L79, L203 (superseded on the Prison)", 13, {"note":"the first sabotage unlocks Prison RESEARCH, not the Prison itself"});
  add("tribunal.isRoom", false, "LOCKED", "DD L79", 13);
  add("tribunal.openItems", "OPEN: dissent spike numbers; judges against population; the population 75 gate; whether skipping the judges counts as overruling", "OPEN", "DD L257 (open item 15)", 13, {"label":"INERT"});
  add("barracks.trainingMedical.access", "open to everyone", "LOCKED", "DD L616 (replaces DD L454); DD L590 (earlier)", 13, {"note":"barracks, training and medical stay open (replaces DD L454)"});
  add("securityDoor.unlock", "biochemistryBuilt", "LOCKED", "DD L610; DD L594, L606, L481", 13, {"note":"the door is available only after Biochem is BUILT"});
  add("securityDoor.count", "oneUpgradePerMilitaryRoom", "LOCKED", "DD L610; DD L598 (earlier)", 13);
  add("securityDoor.rooms", ["prison","biochemistry","torture","armory"], "LOCKED", "DD L610, L616", 13, {"note":"Medical is not military"});
  add("securityDoor.draw", 1, "LOCKED", "DD L54", 13);
  add("securityDoor.overdraw", "sameChanceAsAnyRoom; failOpenIfUnpowered", "LOCKED", "DD L457", 13);
  add("securityDoor.researchCapExempt", true, "design-DECISION", "design-REVIEW-r2d section 8; design-REVIEW-r2e section 6; DD L436", 8, { note: "design-DECISION: tunable, changeable by the designer." });
  add("securityDoor.costs", "OPEN: the working proposal is the securityDoor.cost.* rows (reading A), labelled and changeable by the designer", "OPEN", "not on file", 13, {"label":"the proposal rows are read only through D.proposed()"});
  add("build.upgradeCost", "baseTimesNewTier", "LOCKED", "DD L304", 8, {"note":"SUPERSEDED in 0.12.0 by upgrade.cost; was: the upgrade to tier n costs the base cost x n"});
  add("barracks.beds", [10,20,30,40,50], "LOCKED", "DD L74", 8);
  add("dormitory.beds", [15,30,45], "LOCKED", "DD L592", 8);
  add("recRoom.capacity", [3,6,9], "LOCKED", "DD L76", 8);
  add("cafeteria.seats", [50,100,150], "LOCKED", "DD L340", 8);
  add("training.days", 7.5, "LOCKED", "DD L197, L472", 8);
  add("biochem.days", [3,3], "LOCKED", "DD L475", 8, {"row":"biochem.weaknessDays / protectionDays"});
  add("floorClear.time", 1, "LOCKED", "DD L286, L493", 8, {"note":"about 1 game day, 1 engineer, no cost, unlimited depth"});
  add("cleanup.starterRooms", 2, "LOCKED", "DD L85, L205", 7);
  add("cleanup.weeksPerRoom", 1, "LOCKED", "DD L177, L553", 7);
  add("cleanup.yieldPerRoom", 25, "LOCKED", "DD L277, L304", 7, {"note":"25 each, 50 in all"});
  add("cleanup.outsideBuildCap", true, "design-DECISION", "design-REVIEW-r2e section 9 item 12; DD L177, L553", 8, { note: "design-DECISION: tunable, changeable by the designer." });
  add("room.buildDays.perRoom", "OPEN; until then the build takes the cap itself, room.buildDaysMax", "OPEN", "design-REVIEW-r2e section 9 item 13; DD L614, L616", 8, {"label":"INERT: placeholder = the 4-day cap"});
  add("destroy.refundRule", "SOME materials back; the percent is destroy.refundPct (OPEN, Q58)", "RULED-PART", "DD L592 (Q21)", 16, {"row":"destroy.refund","label":"INERT: refund 0 until the percent is ruled"});
  add("deploy.warning", false, "LOCKED", "DD L592 (Q26)", 16, {"note":"no warning when the team takes all plant workers"});
  add("exile.window", 2.5, "LOCKED", "DD L608; DD L139", 5, {"note":"REAL hours the app is open"});
  add("exile.raiderChance", 0.3, "RULED-PART", "DD L139", 5, {"note":"30% per exile; the group scaling is OPEN, so each exile rolls alone"});
  add("exile.delay", [10,40], "LOCKED", "DD L608; DD L139", 5, {"note":"counted in zombie waves"});
  add("exile.pauseWhileClosed", true, "LOCKED", "DD L610", 5);
  add("horde.popStep", {"people":20,"zombies":3}, "LOCKED", "DD L140; MS L6", 5, {"note":"every 20 people adds 3 zombies"});
  add("horde.interval", "OPEN: a separate random clock from the exile rolls; the interval is not on file", "OPEN", "DD L140", 12, {"label":"INERT: no horde ever starts by itself; the size rule can be asked for"});
  add("raider.dice", "sameAsExile", "LOCKED", "DD L379", 12, {"note":"raiders use the same exile dice and hidden-wave timing"});
  add("ammo.costPer10", {"handgun":2,"assaultRifle":4,"shotgun":5,"rifle":6}, "LOCKED", "DD L304", 9);
  add("armor.durabilityTiers", [5,10,20,25,40,45], "LOCKED", "DD L193", 9);
  add("armor.cost", [5,10,20,30,50,70], "LOCKED", "DD L304", 9);
  add("armor.repairPerPoint", {"share":0.5}, "LOCKED", "DD L319", 9, {"note":"(cost / 2) / durability per lost point"});
  add("find.raw", [0.6,0.4,0.25], "LOCKED", "DD L304", 9, {"note":"easy / medium / hard"});
  add("find.gear", {"ammoCache":0.3,"basicArmor":0.15,"midArmor":0.05,"topArmor":0.02}, "LOCKED", "DD L304", 9, {"row":"find.ammoCache / basicArmor / midArmor / topArmor","docDiff":"draft says (hard only) for all four; DD L304 says only the top armor is hard-only, so the other three can be found on any difficulty","note":"top armor: hard missions only (DD L304)"});
  add("mission.days", {"near":1,"mid":2,"far":3}, "LOCKED", "DD L502", 9, {"note":"the team is away the whole time"});
  add("mission.rewardsByDistance", "OPEN: amounts", "OPEN", "DD L505", 9, {"label":"INERT: no reward is given"});
  add("rank.names", ["Rookie","Fish","Greenhorn","Warrior","OG","Veteran"], "LOCKED", "DD L186, L280", 9);
  add("xp.steps", [100,200,400,800,1600], "LOCKED", "DD L187", 9);
  add("formula.rankBase", [32,40,48,56,64,72], "LOCKED", "DD L189", 9);
  add('formula.gearMult', { min: 1, max: 1.1, by: 'tier' }, 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (B7): gear multiplier x1.00 to x1.10 by tier (DD L189). Which gear tier gives which step, and where it applies in the formula, are not on file: the page applies x1.00 until gear tiers exist', 9, { docDiff: 'M2 S10: OPEN -> LOCKED (range only)' });
  add("formula.teamBonus", [2,3,4,5,5,6], "LOCKED", "DD L189", 9, {"note":"per member after the first, by rank: Rookie, Fish, Greenhorn, Warrior, OG, Veteran"});
  add("formula.difficulty", {"easy":5,"medium":-10,"hard":-25}, "LOCKED", "DD L189", 9);
  add("formula.caps", {"easy":90,"medium":85,"hard":75,"floor":5}, "LOCKED", "DD L188-189", 9);
  add('formula.rankBaseWho', 'averageRankRoundedDown', 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (B7): squad rank = average rank rounded down (DD L188)', 9, { newRow: 'new OPEN row from the readings policy; M2 S10: now LOCKED', docDiff: 'M2 S10: OPEN -> LOCKED' });
  add("civilian.breachSkill", {"max":0.95,"k":[25,40]}, "LOCKED", "DD L195", 9, {"note":"p = 0.95 x (1 - e^(-b/k)), k random 25 to 40, never shown"});
  add("backpack.slots", {"perPerson":6,"total":24}, "LOCKED", "MS L9", 9);
  add("loadout.slots", ["weapon","armor"], "LOCKED", "DD L594 (Q40)", 10);
  add("mission.gate.online", 1, "LOCKED", "DD L36; PP L764", 12, {"note":"one plant worker = online"});
  add("mission.gate.peopleOutFinish", true, "LOCKED", "DD L36; PP L765", 12);
  add("mission.gate.perShift", true, "DERIVED", "PP L766", 12, {"label":"derived from the PP line; the gate is applied per shift","note":"no new mission assignment on a shift with no plant worker"});
  add("kit.counts", {"guns":2,"rifles":4,"batons":4}, "LOCKED", "DD L592 (M-750414 Q20)", 16, {"row":"kit.guns / kit.rifle / kit.baton","docDiff":"counts LOCKED; what the guns and rifles are is design-DECISION kit.gunTypes (r3, Q-R9)","note":"2 guns, 4 rifles, 4 batons"});
  add("kit.batonIsBasicMelee", true, "ANSWERED-design", "DD L592; DD L192, L370", 16, {"row":"kit.baton"});
  add("name.format", "firstPlusLastInitial", "LOCKED", "DD L592 (Q27)", 16);
  add("name.list", {"male":120,"female":120}, "RULED-PART", "DD L592; PLAN 13.7", 16, {"note":"list size TP"});
  add("name.rename", true, "LOCKED", "DD L592", 16);
  add("name.maxLen", 12, "TP", "PLAN 13.7", 16);
  add("train.traineeXp", {"maxRank":"Greenhorn","rate":"OPEN"}, "RULED-PART", "DD L197", 12, {"note":"trainees gain XP up to Greenhorn; the rate is OPEN, so no XP is given"});
  add("train.instructorTired", false, "LOCKED", "DD L138, L197", 12, {"note":"the veteran instructor has no tired meter"});
  add("biochem.headcount", 5, "LOCKED", "DD L50", 12);
  add("cafeteria.headcount", 8, "LOCKED", "DD L51", 12);
  add("entrance.guardStopsLeaver", true, "LOCKED", "DD L382", 12);
  add("entrance.switch", "eitherGuardOnShift", "LOCKED", "DD L436", 12);
  add("entrance.trapRules", {"spike":{"raider":"steps around","zombie":"hit"},"electric":{"raider":"hit","zombie":"hit"},"turret":{"raider":"hit","zombie":"hit"}}, "LOCKED", "DD L439", 12);
  add("entrance.effectSizes", "OPEN: damage and effect sizes of traps and turrets", "OPEN", "DD L439", 12, {"label":"INERT"});
  add("ability.source", "traits", "LOCKED", "DD L514", 12, {"note":"abilities come from traits, set from the start, not earned by rank"});
  add("ability.list", "OPEN: the list of abilities", "OPEN", "DD L514", 12, {"label":"INERT"});
  add("break.riotGroupSize", 5, "LOCKED", "DD L612; see also DD L246 (an [OPEN] list line, context only), DD L606", 12, {"docDiff":"same value as break.riotTrigger, typed there; listed for the draft row"});

  add("power.storageBetweenShifts", "none", "design-DECISION", "design, design-REVIEW-m1-r5 L61, L87 (her call); DD L590 N2 (an unstaffed plant shift is a brownout or blackout until someone staffs it); PP L310, L319", 12, {"docDiff":"M2 S2: DERIVED -> design-DECISION", "note": EVM2 + ". No power is stored or carried between shifts: supply is made from the workers on shift this hour (tested, R-R5-7, R-M2-TBL-1). rules-power refuses any other value."});
  add("power.barracksAtPlantZero", true, "LOCKED", "DD L598 (M-750417: barracks keep power when the power plant makes none); DD L53, L174 (never off)", 12, {"note":"the rule is in rules-power as logic with no number (barracks is a fixed room); a test pins the value"});
  add("start.emptyDraw", 4, "LOCKED", "PP L756; DD L53 (barracks 3 + hydroponics idle 1; the command center is self-powered)", 12, {"note":"a TEST FIXTURE value, not a rule number: the empty start's total ask"});
  add("disease.cold", {"slowsPeople":true,"doctorsSlowSpread":true}, "RULED-PART", "DD L313 (cold slows people; doctors slow its spread)", 12, {"note":"the rule is typed; the slowdown amount and the spread cut are OPEN (nothing reads an amount). Disease spread is INERT (Q67)."});
  add("disease.flu", {"becomes":"pneumonia","untreatedPneumonia":"dies","spreadVsCold":"slower"}, "RULED-PART", "DD L313 (flu can turn into pneumonia, which needs antibiotics or the person dies); DD L325 (flu R0 1.3 is slower than a cold, 2.6)", 12, {"note":"the chance to turn into pneumonia is OPEN. Disease spread is INERT (Q67)."});
  add("disease.plague", {"untreated":"dies"}, "LOCKED", "DD L313 (black plague needs antibiotics or they die)", 12);
  add("disease.quickFix", ["quarantine","kill","exile"], "LOCKED", "DD L313 (quarantine, killing or exile are the quick fix for all three)", 12);
  add("medical.antibioticStock", "OPEN: antibiotic stock and patient recovery timers", "OPEN", "DD L204; no number is ruled", 12, {"row":"medical.antibioticStock / recoveryTimers","label":"INERT"});
  add("quartermaster.loadoutKinds", ["permanent","inCaseOfAttack"], "LOCKED", "DD L352 (each civilian gets a permanent loadout or an in-case-of-attack loadout; the player picks in the quartermaster menu)", 12, {"note":"the kinds are typed; the choice is not stored yet (the quartermaster menu comes with the loadout screen, M3b)"});
  add("livestock.chickensGoats", {"found":"eggsAndKids","sliderLogic":"hydroponics"}, "LOCKED", "DD L343 (chickens and goats are found as eggs and kids; same slider logic as hydroponics)", 12, {"note":"livestock output is not simulated in M1; the room has its slots and draw only"});
  add("break.zeroFlip", "dropped", "LOCKED", "DD L598, L606 (M-750417, M-750421: only the flip to saboteur/rioter at 0 goes); DD L106 (dropped)", 12, {"note":"LOCKED as dropped: a break score of 0 flips nobody (tested, R-R5-8)"});
  add("break.buffer", "breakScore", "LOCKED", "DD L606 (the buffer = the break score keeps its 25/15 lines); DD L310", 12, {"note":"the lines are break.softFail and break.hardFail; no second copy of the numbers here"});

  add("disease.R0", {"cold":2.6,"flu":1.3,"plague":3}, "LOCKED", "DD L325", 6, {"note":"real R0 values; the per-shift spread chance is INERT until Q67"});
  add("disease.R0.cold", 2.6, "LOCKED", "DD L325 (cites PMC6326234; paper not opened in r2: not checked)", 17);
  add("disease.R0.flu", 1.3, "LOCKED", "DD L325 (cites PMC4169819; not opened: not checked)", 17);
  add("disease.R0.plague", 3, "LOCKED", "DD L325 (cites PMC2566243; not opened: not checked)", 17);
  add("disease.D.flu", 7, "PROPOSED", "https://www.cdc.gov/flu/spread/ : \"beginning one day before symptoms develop and up to five to seven days afte", 17, {"label":"proposal, INERT (Q67)"});
  add("disease.D.cold", 7, "PROPOSED", "https://www.nm.org/healthbeat/healthy-tips/how-long-am-i-contagious : 1 to 4 days before symptoms and 3 to 14 ", 17, {"label":"proposal, INERT (Q67); sources disagree"});
  add("disease.D.plague", 2, "PROPOSED", "https://www.who.int/news-room/fact-sheets/detail/plague : untreated pneumonic plague fatal within 18 to 24 hou", 17, {"label":"proposal, INERT (Q67): time to death, not an infectious period; a stand-in only"});
  add("disease.M", "OPEN until DL's sim gives it: mean roommates per shift, measured", "OPEN", "none; no value invented", 17, {"label":"INERT"});

  var EVD = 'design-DECISION: tunable, changeable by the designer';
  var EVD5 = 'design-DECISION: tunable, changeable by the designer';
  var EVD4 = 'design-DECISION: tunable, changeable by the designer';
  add('exile.delayShape', 'uniform', 'design-DECISION', 'design verdict Q-R7; DD L139, L608 (the range 10 to 40)', 5, { newRow: 'new design-DECISION row (Q-R7)', note: EVD + '. The delay is a uniform whole number inside exile.delay, counted in zombie waves.' });

  add('research.lab', { biochemistry: 'engineering', securityDoor: 'engineering' }, 'design-DECISION', 'design verdict Q-R8; DD L436, L152 (engineers research entrance upgrades); DD L33, L149', 8, { newRow: 'new design-DECISION row (Q-R8, replaces my r2 reading that the door was researched in the Biochemistry lab)', note: EVD + '. Biochemistry research and Security Door research both run in the ENGINEERING lab: Biochemistry does not exist until it is built. The door is still available only after Biochemistry is BUILT (DD L610).' });

  add('kit.gunTypes', { guns: 'handgun', rifles: 'assaultRifle', batons: 'baton' }, 'design-DECISION', 'design verdict Q-R9; DD L192 (civilians: melee, handgun and assault rifle at most), DD L592 (the counts)', 16, { newRow: 'new design-DECISION row (Q-R9)', note: EVD + '. The 2 starting guns are handguns and the kit\'s 4 rifles are ASSAULT RIFLES, so the weapon list stays melee / handgun / assault rifle.' });
  add('civilian.weapons', { melee: ['baton', 'bat', 'pipe'], guns: ['handgun', 'assaultRifle'] }, 'RULED-PART', 'DD L192 (guns: handgun and assault rifle at most); DD L592 (batons); melee names bat and pipe are a reading, not in the DD', 9, { newRow: 'new row in r3 (DD L192 list)', docDiff: 'r4 F4: status RULED-PART not LOCKED, because bat and pipe are not named in the DD (DD names batons at L592; guns follow L192). Q-R18 accept: plain rifle and shotgun are soldier-only (L192, L304).', note: 'READING (not LOCKED). Guns are cited (DD L192). Melee: baton is cited (L592); bat and pipe are a reading so civilians have more than one melee kind. A plain rifle or shotgun is soldier-only (Q-R18, DD L192 + L304).' });
  add('riot.civiliansWithKitGuns', true, 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (riot.civiliansWithKitGuns A): yes, any weapon counts as armed, so a civilian holding a kit gun counts toward the riot trigger (DD L110, L610, L616); the riot rule already counts anyone holding a weapon', 5, { newRow: 'new OPEN row (r4): Q-R9 side effect; M2 S10: now LOCKED', docDiff: 'M2 S10: OPEN -> LOCKED' });

  add('mission.tieBreak', 'seededCoinFlip', 'LOCKED', 'DD L189 ("ties by coin flip")', 9, { newRow: 'new row in r3; r4 F2: re-labelled LOCKED because DD L189 already says ties by coin flip, not an design decision', docDiff: 'was tagged design-DECISION in r3 with the note that a tie is not described; the DD text is "Lowest-ranked member is hurt on failure; ties by coin flip." Behaviour (seeded coin flip) is unchanged.', note: 'LOCKED (DD L189). The bottom-rank member is hurt on a failure; a tie is settled by a coin flip (seeded, so a replay is deterministic).' });

  add('horde.stepRounding', 'wholeSteps', 'design-DECISION', 'design verdict Q-R12; DD L140 (20 people adds 3 zombies)', 5, { newRow: 'new design-DECISION row (Q-R12)', note: EVD + '. Whole steps: 19 people add 0 zombies, 20 add 3, 40 add 6.' });

  add('exile.decideAt', 'windowEnd', 'design-DECISION', 'design verdict Q-R13; DD L139, L608 ("a 2.5 hour window starts at the first exile")', 5, { newRow: 'new design-DECISION row (Q-R13)', note: EVD + '. Everyone exiled inside a window is decided together when the window ends.' });

  add('medical.healThreshold', 'none', 'design-DECISION', 'design verdict B1; DD L319', 6, { newRow: 'new design-DECISION row (B1)', note: 'design-DECISION: tunable, changeable by the designer. No threshold: the old "heal only above 50" reading is dropped.' });
  add('medical.patientsPerDoctor', 5, 'RULED-PART', 'DD L490', 6, { docDiff: 'r4 Q-R15: status RULED-PART not LOCKED; the number 5 is in the DD, using it as the bed count is a reading (medical.bedsEqualPatients)', note: 'one doctor per shift treats up to 5 patients (DD L490). Used as the number of beds at the base tier only because medical.bedsEqualPatients is an design-DECISION reading, not LOCKED.' });
  add('medical.bedsPerUpgrade', 5, 'RULED-PART', 'DD L490', 6, { docDiff: 'r4 Q-R15: status RULED-PART not LOCKED; "each upgrade adds 5 beds" is in the DD, the base "beds = patients" reading is medical.bedsEqualPatients', note: 'each upgrade adds 5 beds (DD L490). Medical has no upgrade tiers in M1, so this is 0 extra beds here.' });
  add('medical.bedsEqualPatients', true, 'design-DECISION', 'design verdict Q-R15; DD L490', 6, { newRow: 'new design-DECISION row (Q-R15): beds = patients is a reading, not LOCKED', note: EVD4 + '. Base bed count equals the "up to 5 patients" a doctor treats (a reading, not LOCKED).' });
  add('medical.stayUntilDischarged', true, 'design-DECISION', 'design verdict Q-R15; DD L204 (patient recovery timers) does not say when a stay ends', 6, { newRow: 'new design-DECISION row (Q-R15): stays until discharged is a reading, not LOCKED', note: EVD4 + '. A patient stays in a bed until a discharge act (or death frees the bed). A reading, not LOCKED.' });
  add('medical.bedsScalePerShift', false, 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (L204): 5 beds per medical room, +5 per upgrade; it does not scale per shift (DD L204, L490)', 6, { newRow: 'new OPEN row (r4): L204 bed capacity per shift; M2 S10: now LOCKED', docDiff: 'M2 S10: OPEN -> LOCKED' });
  add('medical.healNeeds', 'doctorOnShiftAndPower', 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (Q-R16 C): healing needs a doctor on shift AND power (DD L490, L204, L409)', 6, { newRow: 'new OPEN row (r3 Q-R16); M2 S10: now LOCKED', docDiff: 'M2 S10: OPEN -> LOCKED' });
  add('wave.attackPoint', 'frontEntranceOnly', 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (B3 wave posts): waves attack only the front entrance (M4 builds waves; page.waves stays none until then)', 5, { newRow: 'M2 S10' });
  add('wave.defenders', 'armedNearestDefendPoint', 'LOCKED', 'the designer card 7:43 AM 2026-12-04 (B3 wave posts): armed people go to the nearest defend point near the wave and defend (M4)', 5, { newRow: 'M2 S10' });
  add('formula.gearMult.steps', 'evenAcrossTiers', 'TP', 'PROPOSED, not approved: the designer gave only the range x1.00 to x1.10 by tier (card 7:43 AM 2026-12-04); even steps across the gear tiers is a Game Builder proposal', 9, { newRow: 'M2 S10' });
  add('break.failByTrait', { Brave: { soft: 'stopWorking', hard: 'sabotage' }, Greedy: { soft: 'sabotage', hard: 'sabotage' }, Compassionate: { soft: 'stopWorking', hard: 'leave' }, Cowardly: { soft: 'stopWorking', hard: 'leave' } }, 'PROPOSED', 'the designer card 7:43 AM 2026-12-04 (B3b): Game Builder drafts it for the designer\'s approval; source notes DD L310 (soft = sabotage or stop working, hard = sabotage or leave, by trait)', 5, { newRow: 'M2 S10', label: 'INERT: awaiting the designer' });

  add('save.kind', 'snapshot', 'design-DECISION', 'design verdict Q-R14; plan section 9', 16, { newRow: 'new design-DECISION row (Q-R14, replaces the r2 act-replay save)', note: EVD + '. The save is a versioned SNAPSHOT: seed, save version and the full state of the world. Every version bump comes with a migration function. The act log is only an optional debug trail.' });
  add('save.oldReplay', 'refuse', 'design-DECISION', 'design verdict Q-R17 (r4, M-750431); DD L590 (old saves may end; a new game is fine)', 16, { newRow: 'new design-DECISION row (Q-R14); r4 Q-R17: value is refuse, not migrate', docDiff: 'r4: refuse v2 cleanly; no replay migration. The migration chain for v3 and later is kept.', note: EVD4 + '. An old v2 replay save is refused cleanly (a new game is needed). It is never replayed. Snapshot version bumps (v3 and later) still have a migration function per bump.' })

  add('name.publicListCheck', { keep: true, list: 'Pantheon 1.0 (Harvard Dataverse, doi:10.7910/DVN/28201)', licence: 'CC0 1.0', changeNamesWithoutAsking: false }, 'design-DECISION', 'design verdict Q-R11; DD L592 (an original name list)', 16, { newRow: 'new design-DECISION row (Q-R11)', note: EVD + '. Keep the original names; check them against a public famous-names list before M1 closes and report the hits; never change a name without asking.' });
  add('name.blockFamousShapes', true, 'design-DECISION', 'design verdict on names (r4, M-750431): keep all nine single-name hits; block about a dozen most famous First L. look-alikes from the Pantheon ranking', 16, { newRow: 'new design-DECISION row (r4 names)', note: EVD4 + '. Keep all nine single-word hits. The dozen most famous generated shapes (Albert E., Kim K., and the rest in names-check/BLOCKED-SHAPES.md) never generate. The 240 first names are unchanged. r5 swap (' + EVD5 + '): Henry E. (a "Henry VIII of England" quirk of the checker) is unblocked and Karl M. (Karl Marx, next on the same Pantheon ranking) is blocked.' });

  add('camera.mode', 'side', 'LOCKED', 'DD L590 (phase 1 "is just the base and its people"); plan r2f PLAN.md L510 (phase 1 uses only the side cross-section)', 18, { newRow: 'M2 S5' });
  add('camera.topTiltDeg', 30, 'UNUSED-PHASE', 'DD L590; plan r2f PLAN.md L510', 18, { newRow: 'M2 S5', label: 'UNUSED-PHASE: phase 2 and 3 only; nothing in phase 1 reads it' });
  add('light.ambientFrom', { deg: 45, from: 'upper left' }, 'UNUSED-PHASE', 'DD L590; plan r2f PLAN.md L511', 18, { newRow: 'M2 S5', label: 'UNUSED-PHASE: phase 2 and 3 only' });
  add('light.visibilityMask', 'none', 'UNUSED-PHASE', 'DD L590 (phase 3 uses lighting rules to hide unseen areas); plan r2f PLAN.md L511 (a place for a visibility mask; nothing is drawn with it)', 18, { newRow: 'M2 S5', label: 'UNUSED-PHASE: phase 1 shows everything' });
  add('camera.zoomStops', [1], 'LOCKED', 'the designer 2:24 PM 2026-12-04 via design (fixed view: the base at ONE set distance = the normal zoom, panning only, no pinch or zoom button; tap a room to zoom into it at close detail); was fit, 0.5, 1, 2', 18, { newRow: 'M2 S5', note: 'one set view; the overview bake is no longer used' });
  add('camera.defaultZoom', 1, 'LOCKED', 'the designer 2:24 PM 2026-12-04 via design (fixed view: the base at ONE set distance = the normal zoom, panning only, no pinch or zoom button; tap a room to zoom into it at close detail); was fit', 18, { newRow: 'M2 S5' });
  add('camera.flyMs', 450, 'ENGINE', 'src/app.js r5 FLY_MS (look-r8-fix C: tap a room, the camera flies in); engine timing, not a game rule', 18, { newRow: 'M2 S5', row: 'camera.flyMs' });
  add('camera.roomViewFrac', 0.2, 'ENGINE', 'src/app.js r5 viewCenter/camFor (M2 S9: the tapped room sits near the top, the tap panel is under it); layout, not a game rule', 18, { newRow: 'M2 S5', row: 'camera.roomViewFrac' });
  add('camera.roomFloorFrac', 1, 'GB-PICK', 'plan m2-plan-r1 S9 (was 0.35); the designer 2:24 PM 2026-12-04 via design (fixed view: the base at ONE set distance = the normal zoom, panning only, no pinch or zoom button; tap a room to zoom into it at close detail): the tapped room is shown at the biggest native zoom at which one floor is at most this share of the view height (1 = close whenever one floor fits the view)', 18, { newRow: 'M2 S9', note: GBP });
  add('scenes.phase1', ['menu', 'credits', 'base'], 'LOCKED', 'plan r2f PLAN.md L513 (scene registry: menu, credits, base; loadout and Tribunal register later); DD L590 (Q5 Tribunal is a fade-in room scene, held for M3)', 18, { newRow: 'M2 S5' });

  add('grid.digGameMinutes', 60, 'GB-PICK', 'sim.js L28 ("NO PLAN VALUE; placeholder"); plan m2-plan-r1 QUESTIONS M2-Q3 option A', 18, { newRow: 'M2 S6', note: GBP });
  add('grid.stairsGameMinutes', 30, 'GB-PICK', 'sim.js L30 ("NO PLAN VALUE; placeholder"); QUESTIONS M2-Q3 option A', 18, { newRow: 'M2 S6', note: GBP });
  add('grid.surfaceMarginCells', 24, 'GB-PICK', 'sim.js L58 (Game Builder: open surface kept around the base); QUESTIONS M2-Q3 option A', 18, { newRow: 'M2 S6', note: GBP });
  add('grid.roomWidths', { 'command center': 2, medical: 2, 'power plant': 2, hydroponics: 2, barracks: 3, entrance: 1, other: 2 }, 'GB-PICK', 'sim.js L66 (starting widths 2/2/2/2/3, "width TO CONFIRM"); QUESTIONS M2-Q3 option A; entrance 1 = the look-r8-fix front door cell; other 2 = app.js placeRoom width 2', 18, { newRow: 'M2 S6', note: GBP + '. entrance and other are not named in M2-Q3: Game Builder extends the pick; a question for the designer.' });
  add('grid.startFloorsBelow', 2, 'LOCKED', 'DD L85, L205 (two starter abandoned rooms, on level 1 and level 2 below the surface, visible at game start); DD L73 (stairs farthest from the front entrance)', 18, { newRow: 'M2 S6' });
  add('grid.startOpenCells', 2, 'LOCKED', 'the designer call 2026-12-05 10:03 (via Game Builder; replaces grid.startDugHalfWidth 4, GB-PICK, sim.js L158): a NEW game digs out ONLY the stairs and the two starter debris rooms (one on level 1, one on level 2, each 2 cells wide, right of the stairs); every other cell on levels 1 and 2 is solid rock to dig. Saved games keep their layout (no migration)', 18, { newRow: '0.12.0' });

  add('ticker.holdMinRealSec', 6, 'design-DECISION', 'sim.js L51: "design ruling: hold floor 6 s"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.holdMaxRealSec', 9, 'design-DECISION', 'sim.js L52: "design ruling: hold scales with length, capped at 9 s"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.holdCharsPerSec', 15, 'design-DECISION', 'sim.js L53: "design ruling: hold = characters / 15 per second"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.maxWaiting', 4, 'design-DECISION', 'sim.js L54: "design ruling (Q3): about 4 lines waiting at most"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.maxWaitRealSec', 60, 'design-DECISION', 'sim.js L55: "design ruling (Q3): a waiting line older than about 60 real s is dropped, except deaths (TK-26)"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.tk02MinGapRealSec', 120, 'design-DECISION', 'sim.js L56: "design ruling: TK-02 at most once per level every 2 minutes"', 18, { newRow: 'M2 S7', note: EVT });
  add('ticker.showPlaceholders', false, 'design-DECISION', 'sim.js L57 (rule flow); app.js look-r8-fix A: an event with no approved line shows nothing', 18, { newRow: 'M2 S7', note: 'design-DECISION: tunable, changeable by the designer. The page passed false since look-r8-fix A; the table now holds that value.' });
  add('engine.msPerSec', 1000, 'ENGINE', 'engine: unit conversion (milliseconds per second)', 18, { newRow: 'M2 S7' });
  add('engine.minPerHour', 60, 'ENGINE', 'engine: unit conversion (game minutes per game hour)', 18, { newRow: 'M2 S7' });
  add('page.waves', 'none', 'GB-PICK', 'plan m2-plan-r1 QUESTIONS M2-Q2 option A: no zombie waves on the page until M4 (raiders in waves and the horde are M4, plan r2f PLAN.md L313, L324)', 18, { newRow: 'M2 S7', note: GBP });
  add('page.oldSaveKey', 'deadworld.save1', 'LOCKED', 'plan r2f PLAN.md L502 (v1 saves are never loaded and never deleted); DD L590 Q11 (old saves may end)', 18, { newRow: 'M2 S7' });

  add('page.autoStart', true, 'LOCKED', 'the designer 7:46 AM 2026-12-04: NO TAP anywhere: the Slimetrail logo and its song, then the credits page, then the menu, each moving on by itself; art, sound and timing of the logo stay byte-exact (slimesplash/ is not edited)', 18, { newRow: 'M2 S10' });
  add('credits.pageSec', 5, 'LOCKED', 'plan r2f PLAN.md L267 / DD L588; the designer 7:46 AM 2026-12-04 (the 5-second counter runs, then the menu comes up by itself)', 11, { newRow: 'M2 S10' });
  add('audio.vol.creditsBed', 0.5, 'EXISTING', 'sound-fit-r5/sound-map.json dw-scr-credits_bed volume 0.5 (Music Lead delivery, sha f386cb89)', 18, { newRow: 'M2 S10' });
  add('audio.vol.menuLoop', 0.5, 'EXISTING', 'sound-fit-r5/sound-map.json dw-scr-menu_loop volume 0.5 (sha 6801648a)', 18, { newRow: 'M2 S10' });
  add('audio.vol.menuSting', 0.85, 'EXISTING', 'sound-fit-r5/sound-map.json dw-scr-logo_c volume 0.85 (sha 0d1d5a3f)', 18, { newRow: 'M2 S10' });
  add('audio.crossfadeStartMs', 3750, 'EXISTING', 'sound-fit-r5 NOTES.md section 4 (credits bed to menu loop, equal power, starts at t=3750 ms of the credits screen, ends at 5000 ms when the counter hits 0)', 18, { newRow: 'M2 S10' });
  add('audio.crossfadeMs', 1250, 'EXISTING', 'sound-fit-r5 NOTES.md section 4 (1250 ms = one half-note at 96 BPM)', 18, { newRow: 'M2 S10' });
  add('audio.menuStingMs', 2500, 'EXISTING', 'sound-fit-r5/sound-map.json dw-scr-logo_c length 2.50 s', 18, { newRow: 'M2 S10' });
  add('audio.menuStingId', 'dw-scr-logo_c', 'LOCKED', 'the designer 7:44 AM 2026-12-04: logo C "Pulse" for the Dead World MENU screen only, never the Slimetrail logo splash; the designer 7:45 AM: plan approved: play once when the menu opens, menu loop ducked under it and back up after it', 18, { newRow: 'M2 S10' });
  add('audio.menuDuck', 0.25, 'TP', 'PROPOSED, not approved: the designer 7:44 AM 2026-12-04 said only "for the menu" (placement and ducking are a Game Builder proposal, a working value so the sting can be heard); plan m2-plan-r1 S10', 18, { newRow: 'M2 S10', note: GBP });
  add('audio.menuDuckRampMs', 200, 'TP', 'PROPOSED, not approved; plan m2-plan-r1 S10 (duck down and back up ramp; not on file)', 18, { newRow: 'M2 S10', note: GBP });
  add('audio.menuStingPlace', 'menu-shown', 'TP', 'PROPOSED, not approved: the designer 7:44 AM 2026-12-04: logo C is for the menu; WHEN on the menu it plays (once, the moment the menu screen appears) is a Game Builder PROPOSAL awaiting the designer', 18, { newRow: 'M2 S10' });
  add('audio.autoStartTries', 50, 'ENGINE', 'engine: how many times the auto-start retries sending its one click if the splash is not built yet', 18, { newRow: 'M2 S10' });
  add('audio.tickMs', 40, 'ENGINE', 'engine: how often the page sets the music gains from its own clock (not the audio clock, so a blocked or suspended audio context never holds the screens up)', 18, { newRow: 'M2 S10' });

  function peek(key) { var e = T[key]; if (!e) throw new Error('unknown data-table key ' + key); return e; }
  function v(key) { var e = peek(key); if (!e.active) throw new Error('INERT data-table row read as active: ' + key + ' (' + e.status + ')'); return e.v; }

  var V11 = 'PROPOSED by Game Builder 2026-12-04 (v0.11.0), tunable, changeable by the designer';
  add('clear.otherFree', true, 'PROPOSED', 'the designer rule (corrected): the 2 starter rooms are cleaned for +25 each (cleanup.yieldPerRoom, LOCKED DD L277, no cost); every OTHER new empty spot also shows debris and is cleared free and at once (no ruling on file for them)', 9, { row: 'clear.otherFree', label: V11, newRow: true });
  add('unlock.roomTiers', {
    dormitory: { tier: 2, pop: 'pop.dormResearch' }, 'rec room': { tier: 2, pop: 'pop.tier2' }, quartermaster: { tier: 2, pop: 'pop.tier2' }, training: { tier: 2, pop: 'pop.tier2' },
    prison: { tier: 2, pop: 'pop.tier2', research: 'prison' }, fabrication: { tier: 2, pop: 'pop.tier2', mission: true }, biochemistry: { tier: 2, noPop: true, mission: true, research: 'biochemistry' },
    cafeteria: { tier: 3, pop: 'pop.tier3' }, livestock: { tier: 3, pop: 'pop.tier3', built: 'cafeteria' }, torture: { tier: 3, pop: 'pop.tier3', research: 'torture' }
  }, 'PROPOSED', 'dependency-tree.md tiers 1-3; rule headcounts (pop.tier2 75, pop.tier3 125); rule dormitory at 25 (pop.dormResearch); closest-ruling picks: training/quartermaster/rec room = tier-2 headcount, prison = tier 2 + its research, torture = tier 3 + its research, biochemistry = mission + research (no headcount), livestock = tier 3 + a cafeteria; every type not listed is tier 1 (open at start)', 8, { row: 'unlock.roomTiers', label: V11, newRow: true });
  add('loadout.stock', { rifle: 4, handgun: 2, baton: 4 }, 'LOCKED', 'DD L592 (kit.counts: guns 2, rifles 4, batons 4); confirmed by the owner widget answer 2026-12-05 08:10 AM ET: 4 batons', 11, { row: 'loadout.stock', newRow: 'v0.11.1: PROPOSED 4/2/2 melee -> LOCKED 4 rifles / 2 handguns / 4 batons' });
  add('loadout.slots2', { rifle: ['rifle'], sidearm: ['handgun', 'baton'] }, 'PROPOSED', 'owner rule: one rifle slot + one sidearm slot (handgun or baton)', 11, { row: 'loadout.slots2', label: V11, newRow: true });

  add('engine.salt.missions', 15485863, 'ENGINE', 'engine: separate random stream for the daily mission offers and mission rewards, so they never change the sim stream', 9, { newRow: 'v0.12.0' });
  add('engine.salt.missionResolve', 49979687, 'ENGINE', 'engine: separate random stream for mission success rolls, so they no longer share the exile dice stream (Game Math round 1 part 3 item 2); // PLACEHOLDER: for Game Math and Dynamics Lead', 9, { newRow: 'power-fixes-r7' });
  add('placeholder.mission.xp', { easy: 40, medium: 80, hard: 150 }, 'PROPOSED', 'Game Math round 1 part 4 item 2 (DESIGN): XP each team member gets for a mission won; // PLACEHOLDER: for Game Math and Dynamics Lead', 9, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('placeholder.mission.xpFailShare', 0.5, 'PROPOSED', 'Game Math round 1 part 4 item 2 (DESIGN): a lost mission gives this share of the win XP; // PLACEHOLDER: for Game Math and Dynamics Lead', 9, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('placeholder.mission.wound', { easy: 'melee', medium: 'deepCut', hard: 'gunshot' }, 'PROPOSED', 'Game Math round 1 part 4 item 1: the wound the hurt member takes on a lost mission, by difficulty (the LOCKED wound.amounts: 10, 20, 30); // PLACEHOLDER: for Game Math and Dynamics Lead', 9, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('placeholder.gear.armorTier', { scrap: 2, plate: 4 }, 'PROPOSED', 'GB M4: which of the 6 armor tiers each loadout armor counts as for gearMult (scrap vest, plate vest); no armor = tier 1 = x1.00; // PLACEHOLDER: for Game Math and Dynamics Lead', 9, { label: 'PLACEHOLDER: for Game Math and Dynamics Lead', newRow: true });
  add('engine.salt.card', 32452843, 'ENGINE', 'engine: separate random stream for ID card details (age, intelligence, home state, face), so they never change the sim stream', 11, { newRow: 'v0.12.0' });

  var V12 = 'PROPOSED by Game Builder 2026-12-05 (v0.12.0), tunable, changeable by the designer';
  add('upgrade.needPeople', 'pop.dormResearch', 'LOCKED', 'the designer rule: "Upgrading rooms should not be an option until 25 people reached" (the shared 25-people constant pop.dormResearch, DD L62)', 8, { newRow: 'v0.12.0: room upgrades unlock at 25 people AND the Building research' });
  add('upgrade.research', { materials: 150, days: 3 }, 'PROPOSED', 'the designer rule ("takes a lot of resources to research"): the Room upgrades research, in the Engineering "Building" tab, costs 150 materials and 3 game days of engineering work; it takes 1 of the 2 research slots while it runs', 8, { newRow: true, label: V12 });
  add('upgrade.cost', { perTier: 60 }, 'PROPOSED', 'the designer rule ("then to actually upgrade", a lot): an upgrade to tier n costs 60 x n materials for every room (replaces the 0.11 reading build cost x n, which made starter-room upgrades free)', 8, { newRow: true, label: V12 });
  add('build.cost.engineering', 20, 'PROPOSED', 'dependency-tree.md tier 1 lists engineering as open at start, but the page game starts with 5 rooms and no way to get one; it is built from the picker for 20 materials (a cleaned starter room gives 25)', 8, { newRow: true, label: V12 });
  add('commandCenter.tiers', ['command', 'lock up'], 'PROPOSED', 'the designer rule: the Lock Up is NOT a separate room and not on the Armory: it is an UPGRADE of the COMMAND CENTER (tier 2). It follows the room-upgrade rule: 25 people, the Room upgrades research (Engineering, Building research), and a cost. The Command center still has no workers (slots.commandCenter 0, LOCKED DD L53-54); the Armory keeps its crafting job, tier and slots', 8, { newRow: true, label: V12 });
  add('upgrade.lockUpCost', 150, 'PROPOSED', 'the designer rule ("costly"): the Command center Lock Up upgrade costs 150 materials (the other room upgrades cost 60 x the new tier, upgrade.cost)', 8, { newRow: true, label: V12 });
  add('lockUp.access', 'soldiers and security only', 'LOCKED', 'the designer rule: until the Command center has the Lock Up upgrade the weapon and armor stock is kept in the BARRACKS and anyone can be given gear (and grab it in an attack); once the Lock Up exists the stock moves there and only soldiers or people assigned to security (Armory workers; Entrance security) can take or be assigned gear. Storage text says Barracks before and Lock Up after', 8, { newRow: 'v0.12.0: weapon and armor stock location and access' });
  add('attack.grab', { who: 'everyone', fromStock: 'free barracks stock', returnAfter: true }, 'PROPOSED', 'the designer rule (grab rule PROPOSED): in a base attack before the Command center has the Lock Up upgrade, every person without a weapon grabs one from the free Barracks stock (rifle first, then handgun, then baton, one each); the weapons go back to the stock when the attack ends', 8, { newRow: true, label: V12 });
  add('mission.types', ['food', 'resource', 'rescue'], 'LOCKED', 'the designer rule: three mission tabs in the Command center: Food run, Resource run, Rescue run; the player picks the type', 9, { newRow: 'v0.12.0: mission types' });
  add('mission.diffByDistance', { easy: 'near', medium: 'mid', hard: 'far' }, 'LOCKED', 'Dialogue / the designer rank rule: difficulty easy = near, medium = mid, hard = far (DD L502 days 1 / 2 / 3)', 9, { newRow: 'v0.12.0: difficulty to distance' });
  add('mission.offer.smallBase', { people: 'pop.dormResearch', rule: 'one easy, one medium, one hard, matched to the three types at random' }, 'LOCKED', 'the designer rule: new difficulties every game day; under 25 people the three missions are exactly one easy, one medium and one hard, randomly matched to Food / Resource / Rescue', 9, { newRow: 'v0.12.0: daily mission difficulties, under 25 people' });
  add('mission.offer.bigBase', { rule: 'each mission rolled on its own' }, 'LOCKED', 'the designer rule: at 25 people or more each mission difficulty is rolled on its own (all hard, all easy, two easy one hard, any mix)', 9, { newRow: 'v0.12.0: daily mission difficulties, 25+ people' });
  add('mission.offer.odds', { easy: 1, medium: 1, hard: 1 }, 'PROPOSED', 'the designer rule: odds of each difficulty for the 25+ roll; default equal thirds (weights 1 : 1 : 1)', 9, { newRow: true, label: V12 });
  add('mission.reward', { resource: { easy: 20, medium: 40, hard: 70 }, food: { easy: 15, medium: 30, hard: 50 }, rescue: { easy: 1, medium: 2, hard: 3 } }, 'PROPOSED', 'the designer rule: Resources give materials, Food runs give food (person-days), Rescue runs give new survivors; amounts by difficulty are PROPOSED (the old row mission.rewardsByDistance stays OPEN)', 9, { newRow: true, label: V12 });
  add('mission.rewardMult.onlyOnSuccess', true, 'PROPOSED', 'a reward is paid only when the mission succeeds (the success roll is the existing rank / difficulty formula)', 9, { newRow: true, label: V12 });
  add('card.leaderView', { tyrantAt: 3, benevolentAt: 3, traitBias: { Brave: 0, Greedy: 1, Compassionate: 0, Cowardly: 1 } }, 'PROPOSED', 'the designer rule: each person has a view of the leader, tyrant / neutral / benevolent. The game had no such value, so it is added: base tyranny steps (tyranny.steps) plus a small bias by trait; score = steps + bias; a score of tyrantAt or more = tyrant, minus benevolentAt or less = benevolent', 11, { newRow: true, label: V12 });
  add('card.moraleBands', { lowBelowPct: 50, highFromPct: 85, perStep: 2 }, 'PROPOSED', 'the designer rule: the mood line is picked by morale low / mid / high; morale = the person break score as a percent of their ceiling (break.startByTrait) plus 2 points per tribunal morale step; under 50 is low, 85 or more is high', 11, { newRow: true, label: V12 });
  add('card.moodVariants', 4, 'LOCKED', 'the designer rule: 4 lines per morale x leader-view mix; the line is picked by person id modulo 4', 11, { newRow: 'v0.12.0: 4 mood lines per mix' });
  add('card.intelligence', { min: 3, max: 10 }, 'PROPOSED', 'the designer rule: the ID card shows Intelligence; the game had none, so it is a fixed number 3 to 10 drawn from the base seed and the person id (never changes, nothing in the rules reads it yet)', 11, { newRow: true, label: V12 });
  add('card.age', { min: 18, max: 64 }, 'PROPOSED', 'the designer rule: the ID card shows Age; drawn like Intelligence, 18 to 64 (the game is 18+)', 11, { newRow: true, label: V12 });
  add('loadout.armorStock', { scrap: 4, plate: 2 }, 'PROPOSED', 'the designer rule: the loadout card picks armor from a shared stock; the data had none, so it is added: 4 scrap vests and 2 plate vests (kept with the weapons: in the Barracks before an Armory exists, then the Armory); one armor per person', 11, { newRow: true, label: V12 });
  add('loadout.squadSize', 4, 'LOCKED', 'the designer rule: four squad slots side by side; same as the mission team size 1 to 4 (mission.teamSize, DD L289)', 11, { newRow: 'v0.12.0: four squad slots' });
  add('loadout.anim', { phasein: { frames: 7, ms: 600 }, walk: { frames: 30, ms: 2500 }, idle: { frames: 1 } }, 'LOCKED', 'the designer rule: assigning a person plays the sealed r6 strips: phase-in (7 frames, 0.6 s), walk-up (30 frames, 2.5 s), then idle', 11, { newRow: 'v0.12.0: loadout animation' });

  add('hunger.rules', {
    max: 100, start: 100,
    eatAtOrBelow: 25,
    dropPerHour: 3,
    hungryDayAtOrBelow: 25,
    countRule: 'shortfall',
    countExp: 0.5,
    fedDayRelief: 0.25,
    effectDeficitExp: 1,
    effectsFromDay: 3,
    healthLoss: { base: 4, perExtraDay: 2 },
    breakLoss: { base: 3, perExtraDay: 1, maxPerDay: 5 },
    breakRefillFedDay: 2,
    moraleLoss: { base: 1, perExtraDay: 1, maxPerDay: 5 },
    tyrannySteps: { base: 1, extraStepEveryDays: 2 },
    hungryWork: 0.75,
    tripKeepMs: 90000,
    foodRoomOrder: ['cafeteria', 'storage', 'quartermaster', 'hydroponics', 'barracks'],
    bedRoomOrder: ['dormitory', 'barracks']
  }, 'TP', 'the designer rule 2026-12-06 08:06 ET fixed rules (eat at 25%, full ration back to 100, half ration up to 50, one meal a day, several hungry days cost health and morale and raise tyranny); TEAM PROPOSAL numbers: Dynamics Lead balance/r1/BALANCE-r1.md sections 1-3; tunable, changeable by the designer', 4, { newRow: '0.13.0', label: 'hunger meter and rations' });

  var TDL = 'TEAM (DL r2): Dynamics Lead balance round 2, balance/r2/BALANCE-r2.md (sha 15ca29a0), Game Builder 10:34; tunable, changeable by the designer', TGM = 'TEAM (GM r2): Game Math round 2, balance/game-math/round-2 game-math-constants.js (sha 44fecc69, re-pinned 0.13.1; was 501fa3e0) and game-math-formulas.js (sha e4c3c4c9) and seed-saving.js; Game Builder 10:14/10:34; tunable, changeable by the designer';
  add('storage.noRoomCap', 60, 'TP', TGM + '; GB 10:09 (start base has no storage room): loose stock cap with no Storage room; a Storage room REPLACES it with storage.capacity by tier', 8, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('storage.countsSeed', true, 'TP', TGM + ': seed packets count against the storage cap; over the cap food is cut first, then seed (applyStorageCap)', 8, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('storage.lossRule', 'allStockAnyUnguardedShift', 'TP', TGM + '; GB 9:33: the LOCKED 5% (storage.lossNoGuardPerDay) hits ALL stock (food, seed, materials) on any day with an unguarded shift; not scaled by the share of unguarded shifts', 8, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('storage.guardRooms', ['entrance', 'armory', 'security door'], 'TP', TGM + ' (rooms.guardRooms); GB 10:34: a shift is guarded when at least 1 guard is on duty in an entrance, armory or security door', 8, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('securityDoor.guardSlots', 1, 'TP', TGM + '; GB 10:14 item 6: a security door gets a guard worker slot (one guard a shift)', 13, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('seed.replant', { option: 'B', share: 0.125, cycleDays: 7, startPackets: 12, startViability: 0.8, freshViability: 0.9, cureDays: 3, decayPerDayGood: 0.005, decayPerDayBad: 0.02, badStorageGrime: 50, edibleRatio: 1, blightSavesSeed: false, hybridOffTypeLoss: 0.3, rootDeathDarkHours: 12 }, 'TP', TGM + '; BALANCE-r2 section 3 (GB 9:29 calls): Option B, 12.5% of the cycle gross at each 7-day cycle start, a shortfall plants part of the bed; 12 packets at 80%; saved seed plantable after 3 days; germination -0.5%/day with a clean storage room, -2% without; seed edible 1:1; blight saves no seed; total loss or 12 dark hours forces a replant', 4, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('seed.plot', { perFarmerDay: 2.5, viability: 0.95 }, 'TP', TDL + ' (section 3 choice a: 2.5 a day, the lowest option); viability 0.95 is ' + TGM, 4, { newRow: 'DL r2', label: 'TEAM (DL r2)' });
  add('seed.finds', { chance: { easy: 0.2, medium: 0.35, hard: 0.5 }, packets: { easy: 4, medium: 8, hard: 12 }, viability: [0.5, 0.85], hybridShare: 0.5 }, 'TP', TDL + ' (section 3 choice b: keep the Game Math values x1); ' + TGM, 9, { newRow: 'DL r2', label: 'TEAM (DL r2)' });
  add('engine.salt.seedFind', 67867967, 'ENGINE', 'engine: separate random stream for seed finds on food runs, so they never change the sim stream', 9, { newRow: 'DL r2' });
  add('power.generatorFault', { failToRunPerHour: 0.00118, failGrimeMult: 4, repairHours: 8 }, 'TP', TGM + ' (power.failToRunPerHour, failGrimeMult, repairHours; brownoutHour): a running plant fails with chance 1 - exp(-rate x (1 + mult x grime/100)) each hour; it is down for repairHours', 3, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('engine.salt.generator', 86028121, 'ENGINE', 'engine: separate random stream for generator faults, so they never change the sim stream', 3, { newRow: 'DL r2' });
  add('power.barracksReserve', { hours: 8 }, 'TP', TDL + '; GB 10:34: in a blackout the barracks draws its normal amount from a reserve holding this many hours of its draw; empty = draws 0 and goes dark; it refills only from spare plant power. // TEAM (DL r2) placeholder', 3, { newRow: 'DL r2', label: 'TEAM (DL r2) placeholder' });
  add('barracks.darkCost', 'OPEN: what a dark barracks costs (rest, morale): for Dynamics Lead', 'OPEN', TDL + '; GB 10:34: dark cost left as a placeholder (BALANCE-r2 section 11: not modelled)', 3, { newRow: 'DL r2', label: 'TEAM (DL r2) placeholder, INERT' });
  add('tribunal.verdictCost', { tyranny: { kill: 2, exile: 1, imprisoned: 0, letgo: 0 }, baseMorale: { kill: -2, exile: -1, imprisoned: 0, letgo: 0 } }, 'TP', TGM + ' (tribunal.verdictTyranny, verdictBaseMorale); GB 10:34: apply the verdict costs (the LOCKED rule only says death verdicts spike tyranny and exile less, DD L132)', 13, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('win.atBase', { people: 6, day: 60, refugeesCount: true }, 'TP', TDL + ' (aims: win = 6+ people at base on day 60); GB 10:34: rescued people and refugees count toward the line', 16, { newRow: 'DL r2', label: 'TEAM (DL r2)' });
  var TDL3 = 'TEAM (DL r3): Dynamics Lead round 3 via Game Builder 10:39 ET 2026-12-06 (storage room); tunable, changeable by the designer';
  add('build.cost.storage', 10, 'TP', TDL3 + ': building a Storage room costs 10 materials', 8, { newRow: 'DL r3', label: 'TEAM (DL r3)' });
  add('build.storage', { digHours: 2, workerHoursPerDay: 8, days: 4 }, 'TP', TDL3 + ': a 2-hour dig, then 8 worker-hours a day for 4 days (32 worker-hours); built, it raises the cap from storage.noRoomCap 60 to storage.capacity 200', 8, { newRow: 'DL r3', label: 'TEAM (DL r3)' });
  add('build.darkEngineering', { speed: 0.5 }, 'TP', TDL + '; GB 10:42: while the base has an Engineering room and it is dark, a builder-hour counts this much. // TEAM (DL r2) placeholder for Dynamics Lead', 8, { newRow: 'DL r2', label: 'TEAM (DL r2) placeholder' });
  add('mission.hardFailLoss', { difficulty: 'hard', chance: 0.1 }, 'TP', TGM + ' (mission.hardFailLossChance 0.1); GB 10:42: on a lost hard mission the hurt member does not come back (dies) 10% of the time', 9, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  add('engine.salt.missionLoss', 32452867, 'ENGINE', 'engine: separate random stream for the hard-mission loss roll, so it never changes the sim stream', 9, { newRow: 'DL r2' });
  add('power.rotation', { litCapHours: 6, joinDarkToday: 'tierMax' }, 'TP', TGM + ' (power.litCap 6, power.joinDarkToday tierMax, rollingShed); GB 10:42: inside a tier, hours lit since the last dark count up to 6 at most; past that, rooms tie and the lowest room id is cut first; GB 12:11/12:39 (0.13.1): a room joining mid-day starts level with the most-dark room of its tier', 3, { newRow: 'DL r2', label: 'TEAM (GM r2)' });
  function proposed(key) { var e = peek(key); if (e.status !== 'PROPOSED') throw new Error('not a PROPOSED row: ' + key + ' (' + e.status + ')'); return e.v; }
  function keys() { return Object.keys(T); }
  return { table: T, peek: peek, v: v, proposed: proposed, keys: keys, ACTIVE_STATUS: ACTIVE_STATUS };
});

