(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rules-clock.js')); else root.DWResearch = factory(root.DWData, root.DWClock); })(typeof self !== 'undefined' ? self : this, function (D, Clock) {
  'use strict';
  function init() { return { active: [], done: {}, nextId: 1 }; }
  function ruledHours(kind) {
    if (kind === 'securityDoor') return D.proposed('securityDoor.time.research') * Clock.hoursPerDay();
    if (kind === 'roomUpgrade') return D.proposed('upgrade.research').days * Clock.hoursPerDay();
    return null;
  }
  function start(rs, kind, opts) {
    opts = opts || {};
    if (rs.done[kind]) return { ok: false, why: 'already researched' };
    if (rs.active.some(function (p) { return p.kind === kind; })) return { ok: false, why: 'already running' };
    if (rs.active.length >= D.v('research.concurrentMax')) return { ok: false, why: 'no free research slot' };
    var hours = opts.hours != null ? opts.hours : ruledHours(kind);
    var p = { id: rs.nextId++, kind: kind, lab: opts.lab || 'engineering', hoursNeeded: hours, progress: 0 };
    rs.active.push(p); return { ok: true, project: p };
  }

  function speed(p, staff) {
    if (p.lab === 'engineering') { var e = staff.engineers || 0; return e <= 0 ? 0 : e === 1 ? D.v('research.oneEngineerSpeed') : 1; }
    return staff.slots ? Math.min(1, (staff.staffed || 0) / staff.slots) : 0;
  }

  function tick(rs, staffFor) {
    var finished = [];
    rs.active.forEach(function (p) { if (p.hoursNeeded == null) return; p.progress += speed(p, staffFor(p)); if (p.progress + D.v('engine.epsilon') >= p.hoursNeeded) finished.push(p); });
    finished.forEach(function (p) { rs.active.splice(rs.active.indexOf(p), 1); rs.done[p.kind] = true; });
    return finished.map(function (p) { return p.kind; });
  }
  function isFree(item) { return D.v('research.freeItems').indexOf(item) >= 0; }
  function designCost(buildCost) { return buildCost * D.v('research.newDesignCostMult'); }
  return { init: init, start: start, tick: tick, speed: speed, ruledHours: ruledHours, isFree: isFree, designCost: designCost };
});

