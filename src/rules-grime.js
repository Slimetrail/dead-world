(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWGrime = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var HEAVY = { 'dormitory': 'dormitory', 'cafeteria': 'cafeteria', 'medical': 'medical', 'barracks': 'barracks', 'power plant': 'powerPlant' };
  function heavy(type) { return !!HEAVY[type] && D.v('grime.heavyUseRooms').indexOf(HEAVY[type]) >= 0; }
  function clamp(g) { var r = D.v('grime.range'); return Math.max(r[0], Math.min(r[1], g)); }
  function gainFor(type, people) {
    if (type === 'stairs' || type === 'storage') return 0;
    return people * D.v('grime.gainPerPersonShift') * (heavy(type) ? D.v('grime.heavyUseMult') : 1);
  }
  function addShift(room, people) { room.grime = clamp((room.grime || 0) + gainFor(room.type, people)); return room.grime; }
  function clean(room) { room.grime = clamp((room.grime || 0) - D.v('grime.cleanPerMaintShift')); return room.grime; }

  function shiftEnd(room, people, cleaned) { if (D.v('grime.orderInShift') !== 'netThenClamp') throw new Error('grime.orderInShift: only net-then-clamp is built');
    room.grime = clamp((room.grime || 0) + gainFor(room.type, people) - (typeof cleaned === 'number' ? cleaned : cleaned ? D.v('grime.cleanPerMaintShift') : 0)); return room.grime; }
  function art(g) { var a = D.v('grime.artStates'), n = Math.floor(g); return n <= a.clean[1] ? 'clean' : n <= a.worn[1] ? 'worn' : 'filthy'; }

  return { gainFor: gainFor, addShift: addShift, clean: clean, shiftEnd: shiftEnd, art: art, heavy: heavy };
});

