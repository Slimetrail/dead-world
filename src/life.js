(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./raster.js')); module.exports.For = factory; }
  else { root.DWLife = factory(root.DWRaster); root.DWLifeFor = factory; }
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  var CELL = 128, WALK_PX_S = 95, CARRY_PX_S = 72, TRIP_ODDS = 0.22;

  var STATIONS = {
    'armory': [{ dx: 76, act: 'work', face: 1 }, { dx: 188, act: 'work', face: 1 }, { dx: 145, act: 'idle', face: -1 }],
    'barracks': [{ dx: 90, act: 'idle', face: 1 }, { dx: 210, act: 'idle', face: -1 }, { dx: 313, act: 'work', face: 1 }, { dx: 239, act: 'idle', face: 1 }],
    'biochemistry': [{ dx: 65, act: 'work', face: 1 }, { dx: 119, act: 'work', face: 1 }, { dx: 156, act: 'idle', face: 1 }],
    'cafeteria': [{ dx: 102, act: 'work', face: 1 }, { dx: 162, act: 'idle', face: -1 }, { dx: 70, act: 'idle', face: 1 }],
    "command center": [{ dx: 76, act: 'work', face: 1 }, { dx: 178, act: 'work', face: 1 }, { dx: 129, act: 'idle', face: -1 }, { dx: 210, act: 'idle', face: -1 }],
    'dormitory': [{ dx: 70, act: 'idle', face: 1 }, { dx: 140, act: 'idle', face: -1 }, { dx: 205, act: 'work', face: 1 }],
    'engineering': [{ dx: 86, act: 'work', face: 1 }, { dx: 183, act: 'work', face: 1 }, { dx: 140, act: 'idle', face: -1 }],
    'entrance': [{ dx: 65, act: 'work', face: -1 }, { dx: 44, act: 'idle', face: 1 }],
    'fabrication': [{ dx: 81, act: 'work', face: 1 }, { dx: 162, act: 'work', face: 1 }, { dx: 210, act: 'idle', face: -1 }],
    'hydroponics': [{ dx: 62, act: 'work', face: 1 }, { dx: 129, act: 'work', face: 1 }, { dx: 196, act: 'work', face: 1 }, { dx: 97, act: 'idle', face: -1 }],
    'livestock': [{ dx: 54, act: 'work', face: 1 }, { dx: 140, act: 'work', face: 1 }, { dx: 205, act: 'idle', face: -1 }],
    'medical': [{ dx: 54, act: 'work', face: -1 }, { dx: 97, act: 'idle', face: 1 }, { dx: 205, act: 'work', face: 1 }, { dx: 145, act: 'idle', face: -1 }],
    "power plant": [{ dx: 70, act: 'work', face: 1 }, { dx: 172, act: 'work', face: 1 }, { dx: 210, act: 'idle', face: -1 }],
    'prison': [{ dx: 76, act: 'idle', face: 1 }, { dx: 194, act: 'idle', face: -1 }, { dx: 129, act: 'work', face: 1 }],
    'quartermaster': [{ dx: 102, act: 'work', face: 1 }, { dx: 199, act: 'idle', face: -1 }],
    "rec room": [{ dx: 86, act: 'work', face: 1 }, { dx: 194, act: 'idle', face: -1 }, { dx: 145, act: 'idle', face: 1 }],
    'storage': [{ dx: 70, act: 'work', face: 1 }, { dx: 156, act: 'work', face: 1 }, { dx: 205, act: 'idle', face: -1 }],
    'torture': [{ dx: 162, act: 'work', face: 1 }, { dx: 70, act: 'idle', face: 1 }],
    'training': [{ dx: 65, act: 'work', face: 1 }, { dx: 140, act: 'work', face: 1 }, { dx: 183, act: 'idle', face: -1 }],
    _built: [{ dx: 64, act: 'work', face: -1 }, { dx: 180, act: 'idle', face: 1 }],
    _cell: [{ dx: 40, act: 'work', face: 1 }, { dx: 90, act: 'idle', face: -1 }]
  };
  var WOODPILE = { f: 0, x: 15, dx: 30, act: 'work', face: 1 };

  function h(a, b, c) { return R.hash(a, b, c); }
  function roomAt(base, f, x) { var c = base.cell(f, x); if (!c.room) return null; for (var i = 0; i < base.rooms.length; i++) if (base.rooms[i].id === c.room) return base.rooms[i]; return null; }
  function homeFor(base, p) {
    var r = roomAt(base, p.f, p.x);
    if (!r && p.f === 0 && base.cell(0, p.x).t === 'open') r = nearestSurfaceRoom(base, p.x);
    if (r) return { f: r.f, x0: r.x * CELL, st: STATIONS[r.type] || STATIONS._built, room: r };
    return { f: p.f, x0: p.x * CELL, st: STATIONS._cell, room: null };
  }
  function surfaceRooms(base) { return base.rooms.filter(function (r) { return r.f === 0; }); }
  function indoorPath(base, a, b) { var x0 = Math.min(a.x, b.x), x1 = Math.max(a.x + a.w, b.x + b.w); for (var x = x0; x < x1; x++) { var t = base.cell(0, x).t; if (t !== 'room' && t !== 'stairs') return false; } return true; }
  function nearestSurfaceRoom(base, x) { var best = null, bd = Infinity; surfaceRooms(base).forEach(function (r) { var d = x < r.x ? r.x - x : x >= r.x + r.w ? x - (r.x + r.w - 1) : 0; if (d < bd) { bd = d; best = r; } }); return best; }
  function anchor(base, p, home, k) {
    var seed = base.seed * 7919 + p.id * 104729;
    var trip = home.f === 0 && home.room && h(k, 1, seed) < TRIP_ODDS && h(k - 1, 1, seed) >= TRIP_ODDS;
    if (trip) {

      var rs = surfaceRooms(base).filter(function (r) { return r !== home.room && indoorPath(base, home.room, r); });
      if (rs.length) { var r = rs[Math.floor(h(k, 3, seed) * rs.length)], st = (STATIONS[r.type] || STATIONS._built)[0]; return { x: r.x * CELL + st.dx, act: 'idle', face: st.face, remote: 'room' }; }
    }
    var s = home.st[Math.floor(h(k, 4, seed) * home.st.length)];
    return { x: home.x0 + s.dx + ((p.id % 3) - 1) * 30, act: s.act, face: s.face, remote: null };
  }

  var waveFace = {};

  function personState(base, p, tMs) {
    if (base.wave) {
      var wx = p.x * CELL + 64 + ((p.id % 5) - 2) * 12, prev = waveFace[p.id];
      var facing = prev && prev.x !== wx ? (wx > prev.x ? 1 : -1) : (prev ? prev.facing : 1);
      waveFace[p.id] = { x: wx, facing: facing };
      var moving = (base.tick - p.lastMoveTick) * base.settings.tickRealMs < 700 && !p.arrived;
      return { f: p.f, x: Math.round(wx), anim: moving ? 'walk' : 'idle', dist: Math.round(tMs * 0.2), ms: tMs, facing: facing, carry: false, mode: 'wave' };
    }
    var home = homeFor(base, p), Lp = 11000 + (p.id * 2654435761 >>> 0) % 6000, off = (p.id * 7741) % Lp;
    var t = tMs + off, k = Math.floor(t / Lp), local = t - k * Lp;
    var A = anchor(base, p, home, k - 1), B = anchor(base, p, home, k);
    var carry = !!A.remote || B.remote === 'room';
    var speed = carry ? CARRY_PX_S : WALK_PX_S, dist = Math.abs(B.x - A.x), walkMs = dist / speed * 1000;
    if (local < walkMs) {
      var x = A.x + (B.x - A.x) * local / walkMs;
      return { f: home.f, x: Math.round(x), anim: carry ? 'carry' : 'walk', dist: Math.round(Math.abs(x - A.x)), ms: local, facing: B.x >= A.x ? 1 : -1, carry: carry, mode: 'life' };
    }
    return { f: home.f, x: Math.round(B.x), anim: B.act, dist: 0, ms: local - walkMs, facing: B.face, carry: false, mode: 'life' };
  }
  function zombieState(base, z, tMs) {
    var wx = z.x * CELL + 64 + ((z.id % 5) - 2) * 10, centre = base.stairsX != null ? base.stairsX / 2 : 5;
    var sp = 0.055 + h(z.id, 1, 77) * 0.035, ph = Math.round(h(z.id, 2, 77) * 56);
    return { f: z.f, x: Math.round(wx), anim: 'zwalk', dist: Math.round(tMs * sp + ph), facing: z.x > centre ? -1 : 1, look: 'Z' + (z.id % 4) };
  }

  function doorPassAllowed(base) { return !base.wave; }

  var NEAR_DOOR_PX = 200, NEAR_CELLS = 3;
  function scared(st, near) {
    near = near || {};
    if (st.anim === 'idle' && near.zombieCells != null && near.zombieCells <= NEAR_CELLS) return true;
    return !!near.door && st.f === 0 && st.anim !== 'carry';
  }
  function doorNear(actors) { return actors.some(function (a) { return a.banging || (a.facing === 1 && a.dx > -NEAR_DOOR_PX); }); }
  return { STATIONS: STATIONS, WOODPILE: WOODPILE, personState: personState, zombieState: zombieState, doorPassAllowed: doorPassAllowed, scared: scared, doorNear: doorNear, NEAR_DOOR_PX: NEAR_DOOR_PX, NEAR_CELLS: NEAR_CELLS, _waveFace: waveFace };
});

