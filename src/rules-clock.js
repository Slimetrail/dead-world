(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWClock = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var SEC_PER_MIN = 60;
  function shiftsPerDay() { return D.v('shift.perDay'); }
  function hoursPerShift() { return D.v('shift.gameHours'); }
  function hoursPerDay() { return shiftsPerDay() * hoursPerShift(); }
  function shiftsPerWeek() { return shiftsPerDay() * D.v('week.days'); }

  function at(hour) {
    var hpd = hoursPerDay(), h = Math.floor(hour), inDay = h % hpd, day = Math.floor(h / hpd);
    return { hour: h, day: day, dayOfWeek: day % D.v('week.days'), week: Math.floor(day / D.v('week.days')), shift: Math.floor(inDay / hoursPerShift()), hourInShift: inDay % hoursPerShift(), shiftIndex: Math.floor(h / hoursPerShift()) };
  }

  function repickHours() { return D.v('overdraw.repickGameHours'); }
  function isShiftStart(hour) { return at(hour).hourInShift === 0; }
  function isDayStart(hour) { return Math.floor(hour) % hoursPerDay() === 0; }

  function realSecPerGameHour() { return SEC_PER_MIN / D.v('clock.gameMinPerRealSec'); }
  function realMinPerDay() { return hoursPerDay() * realSecPerGameHour() / SEC_PER_MIN; }

  var TEST_SPEED_MIN = 1, TEST_SPEED_MAX = 60;
  function speedFromSearch(search, isPublic) {
    if (isPublic) return TEST_SPEED_MIN;
    var m = /(?:^|[?&])speed=([^&#]*)/.exec(String(search || '')); if (!m || !/^\d+$/.test(m[1])) return TEST_SPEED_MIN;
    var n = Number(m[1]); return n >= TEST_SPEED_MIN && n <= TEST_SPEED_MAX ? n : TEST_SPEED_MIN;
  }
  return { speedFromSearch: speedFromSearch, TEST_SPEED_MIN: TEST_SPEED_MIN, TEST_SPEED_MAX: TEST_SPEED_MAX, repickHours: repickHours, shiftsPerDay: shiftsPerDay, hoursPerShift: hoursPerShift, hoursPerDay: hoursPerDay, shiftsPerWeek: shiftsPerWeek, at: at, isShiftStart: isShiftStart, isDayStart: isDayStart, realSecPerGameHour: realSecPerGameHour, realMinPerDay: realMinPerDay };
});

