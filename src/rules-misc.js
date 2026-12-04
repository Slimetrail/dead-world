(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWMisc = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  function headcount(type) { if (type === 'biochemistry') return D.v('biochem.headcount'); if (type === 'cafeteria') return D.v('cafeteria.headcount'); throw new Error('no headcount row for ' + type); }
  function hasTiredMeter(person) { return !(person && person.role === 'instructor' && !D.v('train.instructorTired')); }

  function traineeXpCap() { return D.v('train.traineeXp').maxRank; }
  function traineeXpPerDay() { var r = D.v('train.traineeXp').rate; return typeof r === 'number' ? r : 0; }
  function guardCanStop(guardsOnShift) { return D.v('entrance.guardStopsLeaver') && guardsOnShift > 0; }
  function canFlipSwitch(guardsOnShift) { return guardsOnShift > 0; }

  function trapHits(trap, walker) { var t = D.v('entrance.trapRules')[trap]; if (!t) throw new Error('unknown trap ' + trap); return t[walker] === 'hit'; }
  function abilitiesFrom() { return D.v('ability.source'); }
  return { headcount: headcount, hasTiredMeter: hasTiredMeter, traineeXpCap: traineeXpCap, traineeXpPerDay: traineeXpPerDay, guardCanStop: guardCanStop, canFlipSwitch: canFlipSwitch, trapHits: trapHits, abilitiesFrom: abilitiesFrom };
});

