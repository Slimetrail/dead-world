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

  var CLIMB_MS_PER_FLOOR = 1600, EAT_MS = 6000, SLEEP_MS = 9000, TRIP_MAX_MS = 60000;
  function roomsOfType(base, type) { return base.rooms.filter(function (r) { return r.type === type; }); }
  function stationOf(r) { var st = (STATIONS[r.type] || STATIONS._built)[0]; return { x: r.x * CELL + st.dx, face: st.face }; }
  function pathClear(base, f, xa, xb) { var a = Math.floor(Math.min(xa, xb) / CELL), b = Math.floor(Math.max(xa, xb) / CELL); for (var c = a; c <= b; c++) { var t = base.cell(f, c).t; if (t !== 'room' && t !== 'stairs' && !(f >= 1 && t === 'open')) return false; } return true; }
  function stairsChain(base, f0, f1) { var lo = Math.min(f0, f1), hi = Math.max(f0, f1); for (var f = lo; f <= hi; f++) if (base.cell(f, base.stairsX).t !== 'stairs') return false; return true; }

  function tripPlan(base, p, trip) {
    var start = lifeState(base, p, trip.t0), here = homeFor(base, p), types = base.rooms.map(function (r) { return r.type; }), want = base.tripRoomType ? base.tripRoomType(trip.kind, types) : null;
    if (!want) return null;
    var cands = roomsOfType(base, want).filter(function (r) { return r !== here.room; }); if (!cands.length) return null;
    var tr = null; cands.forEach(function (r) { if (!tr || Math.abs(r.f - start.f) < Math.abs(tr.f - start.f)) tr = r; });
    var dest = stationOf(tr), f0 = start.f, f1 = tr.f, sx = base.stairsX * CELL + CELL / 2, dwell = trip.kind === 'sleep' ? SLEEP_MS : EAT_MS;
    function legsTo(from, ff, tx, tf) {
      var legs = [];
      if (ff === tf) { if (!pathClear(base, ff, from, tx)) return null; legs.push({ k: 'walk', f: ff, a: from, b: tx }); return legs; }
      if (!stairsChain(base, ff, tf) || !pathClear(base, ff, from, sx) || !pathClear(base, tf, sx, tx)) return null;
      legs.push({ k: 'walk', f: ff, a: from, b: sx }); legs.push({ k: 'climb', x: sx, fa: ff, fb: tf }); legs.push({ k: 'walk', f: tf, a: sx, b: tx }); return legs;
    }
    var out = legsTo(start.x, f0, dest.x, f1); if (!out) return null;
    function reverse(legs) { return legs.slice().reverse().map(function (g) { return g.k === 'walk' ? { k: 'walk', f: g.f, a: g.b, b: g.a } : { k: 'climb', x: g.x, fa: g.fb, fb: g.fa }; }); }
    function dur(g) { return g.k === 'walk' ? Math.abs(g.b - g.a) / WALK_PX_S * 1000 : Math.abs(g.fb - g.fa) * CLIMB_MS_PER_FLOOR; }
    var tOut = out.reduce(function (a, g) { return a + dur(g); }, 0), end = lifeState(base, p, trip.t0 + 2 * tOut + dwell);
    var back = legsTo(dest.x, f1, end.f === f0 ? end.x : start.x, f0) || reverse(out);
    var legs = out.concat([{ k: 'dwell', f: f1, x: dest.x, face: dest.face }], back), t = 0;
    legs.forEach(function (g) { g.t0 = t; g.ms = g.k === 'dwell' ? dwell : dur(g); t += g.ms; });
    return { legs: legs, total: t, via: out.some(function (g) { return g.k === 'climb'; }) };
  }
  function tripState(base, p, tMs) {
    var trip = p.trip; if (!trip || tMs < trip.t0) return null;
    if (trip.plan === undefined) trip.plan = tripPlan(base, p, trip);
    var plan = trip.plan; if (!plan) return null;
    var local = tMs - trip.t0; if (local >= plan.total || plan.total > TRIP_MAX_MS) return null;
    var g = null, i, dist = 0; for (i = 0; i < plan.legs.length; i++) { if (local < plan.legs[i].t0 + plan.legs[i].ms || i === plan.legs.length - 1) { g = plan.legs[i]; break; } if (plan.legs[i].k === 'walk') dist += Math.abs(plan.legs[i].b - plan.legs[i].a); }
    var u = g.ms > 0 ? Math.min(1, (local - g.t0) / g.ms) : 1;
    if (g.k === 'dwell') return { f: g.f, fy: g.f, x: Math.round(g.x), anim: 'idle', dist: Math.round(dist), ms: local - g.t0, facing: g.face, carry: false, mode: 'trip', trip: trip.kind };
    if (g.k === 'walk') return { f: g.f, fy: g.f, x: Math.round(g.a + (g.b - g.a) * u), anim: 'walk', dist: Math.round(dist + Math.abs(g.b - g.a) * u), ms: local, facing: g.b >= g.a ? 1 : -1, carry: false, mode: 'trip', trip: trip.kind };
    var fy = g.fa + (g.fb - g.fa) * u; return { f: Math.round(fy), fy: fy, x: Math.round(g.x), anim: 'walk', dist: Math.round(dist + u * Math.abs(g.fb - g.fa) * CELL), ms: local, facing: tripFacing(plan, g), carry: false, mode: 'trip', trip: trip.kind };
  }
  function tripFacing(plan, g) { var n = plan.legs[plan.legs.indexOf(g) + 1]; return n && n.k === 'walk' && n.b < n.a ? -1 : 1; }

  function personState(base, p, tMs) {
    if (p.trip && !base.wave) { var ts = tripState(base, p, tMs); if (ts) return ts; }
    return lifeState(base, p, tMs);
  }
  function lifeState(base, p, tMs) {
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
  return { CLIMB_MS_PER_FLOOR: CLIMB_MS_PER_FLOOR, EAT_MS: EAT_MS, SLEEP_MS: SLEEP_MS, TRIP_MAX_MS: TRIP_MAX_MS, tripPlan: tripPlan, STATIONS: STATIONS, WOODPILE: WOODPILE, personState: personState, zombieState: zombieState, doorPassAllowed: doorPassAllowed, scared: scared, doorNear: doorNear, NEAR_DOOR_PX: NEAR_DOOR_PX, NEAR_CELLS: NEAR_CELLS, _waveFace: waveFace };
});

