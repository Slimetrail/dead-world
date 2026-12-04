(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWStaffing = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';

  var SLOT_KEY = { 'power plant': 'powerPlant', hydroponics: 'hydroponics', engineering: 'engineering', armory: 'armory', fabrication: 'fabrication', medical: 'medical', quartermaster: 'quartermaster', livestock: 'livestock', entrance: 'entrance', prison: 'prison', biochemistry: 'biochemistry', cafeteria: 'cafeteria', training: 'training', torture: 'torture', 'command center': 'commandCenter', barracks: 'barracks', storage: 'storage', stairs: 'stairs', dormitory: 'dormitory', 'rec room': 'recRoom' };

  var missing = [];
  function note(type, why) { var m = type + ': ' + why; if (missing.indexOf(m) < 0) missing.push(m); return 0; }
  function baseSlots(type) {
    var k = SLOT_KEY[type]; if (!k) throw new Error('no slot row for room type ' + type);
    var e = D.table['slots.' + k]; if (!e) return note(type, 'no data-table row slots.' + k);
    try { return e.status === 'PROPOSED' ? D.proposed('slots.' + k) : D.v('slots.' + k); } catch (err) { return note(type, String(err.message || err)); }
  }

  function slots(type, slotUpgrades) {
    var b = baseSlots(type); if (b === 0) return 0;
    return Math.min(D.v('staff.slotCap'), b + (slotUpgrades || 0) * D.v('staff.slotPerUpgrade'));
  }

  function speed(workers) { return workers <= 0 ? 0 : workers === 1 ? D.v('staff.loneWorkerSpeed') : 1; }
  function maintenancePerFloorShift() { return D.v('slots.maintenancePerFloorShift'); }
  return { slots: slots, baseSlots: baseSlots, speed: speed, maintenancePerFloorShift: maintenancePerFloorShift, SLOT_KEY: SLOT_KEY, missing: missing };
});

