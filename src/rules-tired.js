(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWTired = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function range() { return D.v('tired.range'); }
  function top() { return range()[1]; }
  function shiftDelta(worked) { return worked ? D.v('tired.perWorkShift') : D.v('tired.perRestShift'); }
  function apply(p, worked) { var r = range(); p.tired = Math.min(r[1], Math.max(r[0], (p.tired || 0) + shiftDelta(worked))); return p.tired; }
  function dayDelta(workedShifts, shiftsPerDay) { var d = 0; for (var i = 0; i < shiftsPerDay; i++) d += shiftDelta(i < workedShifts); return d; }

  function passesOut(p, worked) {
    if (D.v('tired.passOutTrigger') !== 'reachTop') throw new Error('tired.passOutTrigger: only reachTop is built');
    return !!worked && p.tired >= top();
  }

  function straightShiftsFromZero() { return Math.ceil((top() - range()[0]) / D.v('tired.perWorkShift')); }
  function agrees() { return straightShiftsFromZero() === D.v('tired.passOutAfter'); }
  function afterPassOut() { return D.v('tired.afterPassOut'); }

  function endShift(p, scheduled) {
    if (p.passedOut) {
      apply(p, false); p.passedOut.restLeft -= 1;
      if (p.passedOut.restLeft <= 0) { p.passedOut = null; p.tired = afterPassOut().returnTo; return { type: 'backFromPassOut', person: p.id, tired: p.tired }; }
      return null;
    }
    apply(p, scheduled);
    if (passesOut(p, scheduled)) { p.passedOut = { restLeft: afterPassOut().restShifts }; return { type: 'passedOut', person: p.id, tired: p.tired }; }
    return null;
  }
  return { shiftDelta: shiftDelta, apply: apply, dayDelta: dayDelta, passesOut: passesOut, straightShiftsFromZero: straightShiftsFromZero, agrees: agrees, endShift: endShift, top: top };
});

