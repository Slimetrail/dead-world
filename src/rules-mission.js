(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWMission = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function gateOpen(plantWorkersOnShift) { return plantWorkersOnShift >= D.v('mission.gate.plantWorkersNeeded'); }
  return { gateOpen: gateOpen };
});

