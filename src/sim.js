/* Dead World - M1-B r3 base test: box only, not the stack pick, grey placeholders. Throwaway.
 * r3 (after EVE-CHECK-M1B-r2): dig-done carries moreDigsOnLevel (TK-02 once per dig order); ticker hold settings.
 * r4: moreDigsOnLevel counts unfinished sibling digs (same-tick finishes no longer each report 0).
 * "Urgent" (Eve ruling, M1-B only) = broken rooms OR a wave still live at the day change. LATER: the job board's urgent flag from Dynamics Lead (B2/B3).
 * r2 (2026-11-30, after EVE-CHECK-M1B): arrivals recorded for everyone (dead or alive), specialists come from
 * the 10 starting people (P8), multi-floor chunk settings (P5), barracks 3 cells (TO CONFIRM), extra event data
 * for the ticker (day: urgent count; dig-done: newDeepest), and a TEST-ONLY roomActiveFilter hook used only to
 * prove the off-screen test can fail (P3).
 * Pure simulation (no drawing). Runs the same in Node (tests) and the browser.
 * Spec: PLAN-v7.6.md section 6.0 "M1-B base test" plus the base rules it points to
 * (4.1 clocks, 4.12a Z9 shifts / endless base / starting rooms, 4.16 draw-only-what-you-see,
 * B5 wave response). Every open item is a SETTING (see DEFAULT_SETTINGS and SETTINGS.md).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DWSim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- settings (value + where the value comes from) ----------
  var SETTING_INFO = {
    clockGameMinPerRealSec: [1, 'HIS rule C20 (Jeremy, 1:10 PM ET), his exact words: t4378u "Have it on a min to hour cycle for a day" and t4379u "I real min is 1 game hour", meaning 1 real minute = 1 game hour'],
    tickRealMs: [100, 'engine step, Game Builder (not a design number)'],
    shiftsPerDay: [3, 'HIS rule Z9 (11:22 AM ET): the day has 3 shifts'],
    shiftGameHours: [8, 'PLAN 4.1 example: one shift = 8 game hours'],
    specialistsForFullDay: [3, 'HIS rule Z9: one third idle per missing specialist out of 3'],
    sameShiftOutputPerWorker: [1, 'NO PLAN VALUE (Z9 "gets more done"); placeholder: each worker on the shared shift adds 1x output'],
    digGameMinutes: [60, 'NO PLAN VALUE (bible number later); placeholder'],
    buildRoomGameMinutes: [120, 'NO PLAN VALUE (bible number later); placeholder'],
    buildStairsGameMinutes: [30, 'NO PLAN VALUE; placeholder'],
    c12WorkStopsDuringWave: [true, 'C12 open (team proposal "yes"); example value yes'],
    c1WaveTimeLimitOn: [true, 'C1 open (team proposal); example: on'],
    c1WaveTimeLimitRealSec: [180, 'C1 example: about 3 minutes, then remaining zombies walk away'],
    breakdownOddsPerRoomPerDay: [0.05, 'NO PLAN VALUE (feel preset, Dynamics Lead, B2); placeholder. Same odds on and off screen (his t4350u)'],
    survivorCellsPerSec: [2, 'NO PLAN VALUE; placeholder'],
    zombieCellsPerSec: [1, 'NO PLAN VALUE; placeholder'],
    survivorHp: [5, 'NO PLAN VALUE; placeholder'],
    zombieHp: [3, 'NO PLAN VALUE; placeholder'],
    gunRangeCells: [6, 'NO PLAN VALUE; placeholder (same floor only)'],
    gunHitChance: [0.7, 'NO PLAN VALUE; placeholder'],
    gunIntervalTicks: [10, 'NO PLAN VALUE; placeholder (1 shot per real second)'],
    zombieHitChance: [0.5, 'NO PLAN VALUE; placeholder (wave hit-or-bite rule MI M-010142, numbers not set)'],
    zombieBiteChanceOnHit: [0.3, 'NO PLAN VALUE; placeholder; sets the hidden bite flag only'],
    zombieAttackIntervalTicks: [10, 'NO PLAN VALUE; placeholder'],
    zombieSpawnIntervalTicks: [5, 'NO PLAN VALUE; placeholder'],
    stuckRealSec: [5, 'test definition (Game Builder): not at target and no move for this long = stuck'],
    chunkWidthCells: [8, 'r2 CHUNK-1 option E (CHUNK-PROPOSAL.md): 8 cells wide; TO CONFIRM with Phone Tech Support'],
    chunkFloors: [2, 'r2 CHUNK-1 option E: one chunk spans 2 floors; TO CONFIRM with Phone Tech Support'],
    chunkMarginX: [1, 'r2 CHUNK-1 option E: 1 chunk margin left and right only; TO CONFIRM'],
    chunkMarginY: [0, 'r2 CHUNK-1 option E: no margin up/down (rows load as they scroll in); TO CONFIRM'],
    tickerHoldMinRealSec: [6, 'Eve ruling (EVE-CHECK-M1B-r2): hold floor 6 s'],
    tickerHoldMaxRealSec: [9, 'Eve ruling: hold scales with length, capped at 9 s'],
    tickerHoldCharsPerSec: [15, 'Eve ruling: hold = characters / 15 per second, between the floor and the cap (103 chars = 6.9 s)'],
    tickerMaxWaiting: [4, 'Eve ruling (Q3): about 4 lines waiting at most'],
    tickerMaxWaitRealSec: [60, 'Eve ruling (Q3): a waiting line older than about 60 real s is dropped, except deaths (TK-26)'],
    tickerTk02MinGapRealSec: [120, 'Eve ruling: TK-02 at most once per level every 2 minutes (base clock real seconds)'],
    tickerShowPlaceholders: [true, 'Ticker events with no approved line show a line labelled PLACEHOLDER (t4352u flow); false = show nothing'],
    surfaceMarginCells: [24, 'Game Builder: open surface kept around the base for wave entry; the base itself has no width/depth limit'],
    barracksBeds: [10, 'HIS rule t4344u: barracks for 10 people']
  };
  var DEFAULT_SETTINGS = {};
  Object.keys(SETTING_INFO).forEach(function (k) { DEFAULT_SETTINGS[k] = SETTING_INFO[k][0]; });

  // Starting rooms (his t4344u), all on the surface level 0 (his t4346u).
  var STARTING_ROOMS = [
    ['command center', 2], ['medical', 2], ['power plant', 2], ['hydroponics', 2], ['barracks', 3] // r2: barracks 3 cells = 384x288 (EVE-CHECK-M1B 8; width TO CONFIRM, Dynamics Lead room table)
  ];

  // ---------- seeded RNG (mulberry32) ----------
  function makeRng(seed) {
    var s = seed >>> 0;
    return {
      next: function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      int: function (lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
      get state() { return s; }, set state(v) { s = v >>> 0; }
    };
  }

  // ---------- SHA-256 (pure JS, so Node and browser give the same hash) ----------
  function sha256(str) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var bytes = [];
    var u = unescape(encodeURIComponent(str));
    for (var i = 0; i < u.length; i++) bytes.push(u.charCodeAt(i));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var W = new Array(64);
    function r(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < bytes.length; off += 64) {
      for (var t = 0; t < 16; t++) W[t] = (bytes[off + 4 * t] << 24) | (bytes[off + 4 * t + 1] << 16) | (bytes[off + 4 * t + 2] << 8) | bytes[off + 4 * t + 3];
      for (t = 16; t < 64; t++) {
        var s0 = r(W[t - 15], 7) ^ r(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        var s1 = r(W[t - 2], 17) ^ r(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = r(e, 6) ^ r(e, 11) ^ r(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = r(a, 2) ^ r(a, 13) ^ r(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  // ---------- base ----------
  function key(f, x) { return f + ',' + x; }

  function Base(opts) {
    opts = opts || {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, opts.settings || {});
    this.seed = opts.seed == null ? 1 : opts.seed;
    this.rng = makeRng(this.seed);
    this.tick = 0;            // fixed steps since start; game time is derived, never accumulated
    this.menuOpen = false;    // E1: the game pauses in every menu
    this.cells = new Map();   // only non-default cells. Default: floor 0 = open surface, floor >= 1 = rock
    this.rooms = [];
    this.jobs = [];
    this.people = [];
    this.zombies = [];
    this.wave = null;
    this.waveCount = 0;
    this.log = [];
    this.nextId = 1;
    this.realAccMs = 0;
    this._pathCache = null;
    this.roomActiveFilter = null; // TEST-ONLY: never set by the game; RULE-D2's control sets it to prove the test can fail
    if (opts.empty) return;
    this._setupStart();
  }

  Base.prototype._setupStart = function () {
    // Starting rooms on the surface (his t4344u + t4346u), stairs shaft, two dug floors -> 3 floors.
    var x = 0, self = this;
    STARTING_ROOMS.forEach(function (r) { self._placeRoomNow(r[0], 0, x, r[1]); x += r[1]; });
    var sx = x; // stairs column right of the starting rooms
    for (var f = 0; f <= 2; f++) this.cells.set(key(f, sx), { t: 'stairs' });
    for (f = 1; f <= 2; f++) for (var cx = sx - 4; cx <= sx + 4; cx++) if (cx !== sx) this.cells.set(key(f, cx), { t: 'open' });
    this.stairsX = sx;
    // 10 people for the 10 barracks beds; 2 armed placeholders by default.
    for (var i = 0; i < this.settings.barracksBeds; i++) {
      var room = this.rooms[i % this.rooms.length];
      this.addPerson({ f: 0, x: room.x + (i % room.w), armed: i < 2 });
    }
    this._event('start', { rooms: this.rooms.length, beds: this.settings.barracksBeds });
  };

  Base.prototype._event = function (type, data) {
    this.log.push({ tick: this.tick, type: type, data: data || null });
  };

  // ---- game clock (4.1) ----
  Base.prototype.minPerTick = function () { return this.settings.clockGameMinPerRealSec * this.settings.tickRealMs / 1000; };
  Base.prototype.gameMinutes = function () { return this.tick * this.minPerTick(); };
  Base.prototype.dayMinutes = function () { return this.settings.shiftsPerDay * this.settings.shiftGameHours * 60; };
  Base.prototype.ticksPerShift = function () { return Math.round(this.settings.shiftGameHours * 60 / this.minPerTick()); };
  Base.prototype.ticksPerDay = function () { return this.ticksPerShift() * this.settings.shiftsPerDay; };
  Base.prototype.day = function () { return Math.floor(this.tick / this.ticksPerDay()); };
  Base.prototype.shift = function () { return Math.floor((this.tick % this.ticksPerDay()) / this.ticksPerShift()); };
  Base.prototype.clockText = function () {
    var m = Math.floor((this.tick % this.ticksPerDay()) * this.minPerTick());
    var hh = Math.floor(m / 60), mm = m % 60;
    return 'Day ' + (this.day() + 1) + '  Shift ' + (this.shift() + 1) + '/3  ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  };
  Base.prototype.openMenu = function () { this.menuOpen = true; };
  Base.prototype.closeMenu = function () { this.menuOpen = false; };
  // Real-time driver: feed real elapsed ms; steps a fixed number of ticks. Nothing advances in a menu.
  Base.prototype.update = function (realMs) {
    if (this.menuOpen) { this.realAccMs = 0; return 0; }
    this.realAccMs += Math.min(realMs, 1000);
    var n = 0;
    while (this.realAccMs >= this.settings.tickRealMs) { this.realAccMs -= this.settings.tickRealMs; this.step(); n++; }
    return n;
  };
  Base.prototype.runTicks = function (n) { for (var i = 0; i < n; i++) this.step(); };

  // ---- cells and graph ----
  Base.prototype.cell = function (f, x) {
    var c = this.cells.get(key(f, x));
    if (c) return c;
    return f === 0 ? { t: 'open', def: true } : { t: 'rock', def: true };
  };
  Base.prototype.walkable = function (f, x) { var t = this.cell(f, x).t; return t === 'open' || t === 'room' || t === 'stairs'; };
  Base.prototype.bounds = function () {
    var minX = 0, maxX = 0, maxF = 0;
    this.cells.forEach(function (c, k) {
      var p = k.split(','), f = +p[0], x = +p[1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (c.t !== 'rock' && f > maxF) maxF = f;
    });
    var m = this.settings.surfaceMarginCells;
    return { minX: minX - m, maxX: maxX + m, maxF: maxF, baseMinX: minX, baseMaxX: maxX };
  };
  Base.prototype.lowestLevel = function () { return this.bounds().maxF; };
  Base.prototype.neighbors = function (f, x, b) {
    var out = [];
    if (x - 1 >= b.minX && this.walkable(f, x - 1)) out.push([f, x - 1]);
    if (x + 1 <= b.maxX && this.walkable(f, x + 1)) out.push([f, x + 1]);
    var here = this.cell(f, x).t === 'stairs';
    if (here && f > 0 && this.cell(f - 1, x).t === 'stairs') out.push([f - 1, x]);
    if (here && this.cell(f + 1, x).t === 'stairs') out.push([f + 1, x]);
    return out;
  };
  Base.prototype._invalidate = function () { this._pathCache = null; };
  // Multi-source BFS distance field over the floor + stairs graph.
  Base.prototype.distField = function (sources) {
    var b = this.bounds(), dist = new Map(), q = [], head = 0, self = this;
    sources.forEach(function (s) { var k = key(s[0], s[1]); if (!dist.has(k) && self.walkable(s[0], s[1])) { dist.set(k, 0); q.push(s); } });
    while (head < q.length) {
      var c = q[head++], d = dist.get(key(c[0], c[1]));
      var ns = this.neighbors(c[0], c[1], b);
      for (var i = 0; i < ns.length; i++) { var nk = key(ns[i][0], ns[i][1]); if (!dist.has(nk)) { dist.set(nk, d + 1); q.push(ns[i]); } }
    }
    return dist;
  };
  Base.prototype._fields = function () {
    if (this._pathCache) return this._pathCache;
    var b = this.bounds(), low = b.maxF, lowCells = [];
    for (var x = b.minX; x <= b.maxX; x++) if (this.walkable(low, x)) lowCells.push([low, x]);
    // Armed go to the top level (surface, 4.16): posts at both surface edges of the base footprint.
    var posts = [[0, b.baseMinX], [0, b.baseMaxX]];
    this._pathCache = { low: this.distField(lowCells), top: this.distField(posts), posts: posts, lowLevel: low };
    return this._pathCache;
  };
  Base.prototype.allBaseCellsReachTopAndLowest = function () {
    var fl = this._fields(), missing = 0, self = this;
    this.cells.forEach(function (c, k) {
      if (c.t === 'rock') return;
      if (!fl.low.has(k) || !fl.top.has(k)) missing++;
    });
    return missing;
  };

  // ---- rooms and jobs (dig and place one room on the base clock) ----
  Base.prototype._placeRoomNow = function (type, f, x, w) {
    var r = { id: this.nextId++, type: type, f: f, x: x, w: w, broken: false, upgraded: false, specialists: [], output: 0, idleTicks: 0, workTicks: 0 };
    for (var i = 0; i < w; i++) this.cells.set(key(f, x + i), { t: 'room', room: r.id });
    this.rooms.push(r);
    this._invalidate();
    return r;
  };
  Base.prototype.canDig = function (f, x) {
    if (f < 1 || this.cell(f, x).t !== 'rock') return false;
    if (this.jobs.some(function (j) { return j.f === f && j.x === x; })) return false;
    if (this.walkable(f, x - 1) || this.walkable(f, x + 1)) return true;
    return this.cell(f - 1, x).t === 'stairs'; // dig down under a stair
  };
  Base.prototype.dig = function (f, x) {
    if (!this.canDig(f, x)) return null;
    var j = { id: this.nextId++, kind: 'dig', f: f, x: x, w: 1, need: Math.round(this.settings.digGameMinutes / this.minPerTick()), done: 0, startTick: this.tick };
    this.cells.set(key(f, x), { t: 'rock', digging: j.id });
    this.jobs.push(j); this._event('dig-start', { f: f, x: x });
    return j;
  };
  Base.prototype.canPlaceRoom = function (f, x, w) {
    for (var i = 0; i < w; i++) {
      var c = this.cell(f, x + i);
      if (c.t !== 'open') return false;
      var bx = x + i;
      if (this.jobs.some(function (j) { return j.f === f && bx >= j.x && bx < j.x + j.w; })) return false;
    }
    return true;
  };
  Base.prototype.placeRoom = function (type, f, x, w) {
    if (!this.canPlaceRoom(f, x, w)) return null;
    var j = { id: this.nextId++, kind: 'room', type: type, f: f, x: x, w: w, need: Math.round(this.settings.buildRoomGameMinutes / this.minPerTick()), done: 0, startTick: this.tick };
    this.jobs.push(j); this._event('build-start', { type: type, f: f, x: x, w: w });
    return j;
  };
  Base.prototype.placeStairs = function (f, x) {
    if (this.cell(f, x).t !== 'open') return null;
    var j = { id: this.nextId++, kind: 'stairs', f: f, x: x, w: 1, need: Math.round(this.settings.buildStairsGameMinutes / this.minPerTick()), done: 0, startTick: this.tick };
    this.jobs.push(j); this._event('stairs-start', { f: f, x: x });
    return j;
  };
  Base.prototype._finishJob = function (j) {
    if (j.kind === 'dig') {
      var prevLow = this.bounds().maxF; this.cells.set(key(j.f, j.x), { t: 'open' });
      // r3: how many other dig jobs on this level are still running (0 = this level's current dig order is finished; ticker TK-02 rule)
      // r4 fix (found by the P4 gap-0 test): cells of one order that finish in the SAME tick were all counted as "done", so each
      // reported 0 more and the order gave one line per cell. Count every other dig on this level not yet finished instead.
      var more = this.jobs.filter(function (o) { return o !== j && o.kind === 'dig' && o.f === j.f && o.finishTick == null; }).length;
      this._event('dig-done', { f: j.f, x: j.x, gameMin: this.gameMinutes(), newDeepest: j.f > prevLow, moreDigsOnLevel: more });
    }
    else if (j.kind === 'room') { var r = this._placeRoomNow(j.type, j.f, j.x, j.w); this._event('build-done', { room: r.id, type: j.type, gameMin: this.gameMinutes() }); }
    else if (j.kind === 'stairs') { this.cells.set(key(j.f, j.x), { t: 'stairs' }); this._event('stairs-done', { f: j.f, x: j.x }); }
    j.finishTick = this.tick;
    this._invalidate();
  };

  // ---- people, specialists, 3 shifts (his Z9 rule) ----
  Base.prototype.addPerson = function (p) {
    var person = { id: this.nextId++, f: p.f, x: p.x, armed: !!p.armed, hp: this.settings.survivorHp, alive: true, bitten: false,
      specialty: p.specialty || null, shiftSlot: p.shiftSlot == null ? null : p.shiftSlot, room: p.room || null,
      moveAcc: 0, lastMoveTick: 0, target: null, arrived: false };
    this.people.push(person);
    return person;
  };
  // Assign n specialists to a room. Default: spread over separate shifts (0,1,2,...).
  // sameShift (needs an upgraded room, his Z9): all on shift 0.
  // r2 (EVE-CHECK-M1B P8): specialists are picked from the people already in the base (the 10 starting people);
  // nobody new is added. Throws if there are not enough free living people.
  Base.prototype.staffRoom = function (room, n, sameShift) {
    if (sameShift && !room.upgraded) throw new Error('same-shift staffing needs an upgraded room (his Z9 rule)');
    var self = this;
    room.specialists.forEach(function (id) { var p = self.personById(id); if (p) { p.room = null; p.specialty = null; p.shiftSlot = null; } });
    room.specialists = [];
    var free = this.people.filter(function (p) { return p.alive && p.room == null; });
    if (free.length < n) throw new Error('not enough free people to staff ' + room.type + ': need ' + n + ', free ' + free.length + ' (specialists come from the base, P8)');
    for (var i = 0; i < n; i++) {
      var p = free[i];
      p.specialty = room.type; p.room = room.id; p.shiftSlot = sameShift ? 0 : i % this.settings.shiftsPerDay;
      room.specialists.push(p.id);
    }
  };
  Base.prototype.personById = function (id) { for (var i = 0; i < this.people.length; i++) if (this.people[i].id === id) return this.people[i]; return null; };
  Base.prototype.workersOnShift = function (room, s) {
    var self = this, n = 0;
    room.specialists.forEach(function (id) { var p = self.personById(id); if (p && p.alive && p.shiftSlot === s) n++; });
    return n;
  };
  // Pure formula version of Z9 (separate shifts): idle fraction = missing / 3.
  Base.prototype.idleFractionFormula = function (n) {
    var need = this.settings.specialistsForFullDay;
    return Math.max(0, need - Math.min(n, need)) / need;
  };

  // ---- waves (real-time, B5 response rule t4341u/t4342u; no armory in M1-B -> no locker branch) ----
  Base.prototype.startWave = function (opts) {
    opts = opts || {};
    var b = this.bounds();
    this.waveCount++;
    this.wave = { n: this.waveCount, startTick: this.tick, toSpawn: opts.zombies == null ? 10 : opts.zombies, spawned: 0,
      sides: opts.sides || 'both', killed: 0, hits: 0, bites: 0, over: false, endReason: null, stuck: [], late: [] };
    var fl = this._fields(), self = this;
    this.people.forEach(function (p) {
      if (!p.alive) return;
      p.target = p.armed ? 'top' : 'low';
      p.arrived = false; p.lastMoveTick = self.tick; p.moveAcc = 0;
      p.arrival = null; p.waveTarget = p.target; p.targetLevel = p.armed ? 0 : fl.lowLevel; // r2: kept after death
      var d = (p.armed ? fl.top : fl.low).get(key(p.f, p.x));
      if (d === undefined) self.wave.stuck.push({ id: p.id, why: 'no path' });
    });
    this._event('wave-start', { n: this.waveCount, zombies: this.wave.toSpawn });
    return this.wave;
  };
  Base.prototype._spawnZombie = function () {
    var b = this.bounds(), w = this.wave;
    var side = w.sides === 'left' ? 0 : w.sides === 'right' ? 1 : (w.spawned % 2);
    var z = { id: this.nextId++, f: 0, x: side === 0 ? b.minX + 1 : b.maxX - 1, hp: this.settings.zombieHp, alive: true, moveAcc: 0, lastMoveTick: this.tick, atkCd: 0 };
    this.zombies.push(z); w.spawned++;
  };
  Base.prototype._stepToward = function (u, field) {
    var b = this.bounds(), here = field.get(key(u.f, u.x));
    if (here === undefined || here === 0) return false;
    var ns = this.neighbors(u.f, u.x, b), best = null, bd = here;
    for (var i = 0; i < ns.length; i++) { var d = field.get(key(ns[i][0], ns[i][1])); if (d !== undefined && d < bd) { bd = d; best = ns[i]; } }
    if (!best) return false;
    u.f = best[0]; u.x = best[1]; u.lastMoveTick = this.tick;
    return true;
  };
  // r2: record the arrival itself (floor, cell, tick), so it still counts if the person dies afterwards (EVE-CHECK-M1B P1)
  Base.prototype._arrive = function (p) {
    if (!p.arrived) p.arrival = { f: p.f, x: p.x, tick: this.tick, wave: this.wave ? this.wave.n : null };
    p.arrived = true;
  };
  Base.prototype._waveStep = function () {
    var w = this.wave, s = this.settings, self = this, fl = this._fields(), dt = s.tickRealMs / 1000;
    if (w.spawned < w.toSpawn && (this.tick - w.startTick) % s.zombieSpawnIntervalTicks === 0) this._spawnZombie();
    // survivors move
    this.people.forEach(function (p) {
      if (!p.alive || !p.target) return;
      var field = p.target === 'top' ? fl.top : fl.low;
      var d = field.get(key(p.f, p.x));
      if (d === 0) { self._arrive(p); p.moveAcc = 0; return; }
      p.moveAcc += s.survivorCellsPerSec * dt;
      while (p.moveAcc >= 1 - 1e-9) { p.moveAcc -= 1; if (!self._stepToward(p, field)) break; if (field.get(key(p.f, p.x)) === 0) { self._arrive(p); break; } }
    });
    // armed shoot zombies on the same floor in range
    this.people.forEach(function (p) {
      if (!p.alive || !p.armed) return;
      p.gunCd = (p.gunCd || 0) - 1;
      if (p.gunCd > 0) return;
      var best = null, bd = Infinity;
      self.zombies.forEach(function (z) { if (z.alive && z.f === p.f) { var d = Math.abs(z.x - p.x); if (d <= s.gunRangeCells && (d < bd || (d === bd && z.id < best.id))) { bd = d; best = z; } } });
      if (!best) return;
      p.gunCd = s.gunIntervalTicks;
      if (self.rng.next() < s.gunHitChance) { best.hp--; if (best.hp <= 0) { best.alive = false; w.killed++; } }
    });
    // zombies chase nearest living survivor (field rebuilt each tick), attack when in the same cell
    var alive = this.people.filter(function (p) { return p.alive; });
    var zf = alive.length ? this.distField(alive.map(function (p) { return [p.f, p.x]; })) : null;
    this.zombies.forEach(function (z) {
      if (!z.alive) return;
      if (!zf) { z.lastMoveTick = self.tick; return; }
      var d = zf.get(key(z.f, z.x));
      if (d === 0) {
        z.lastMoveTick = self.tick; // attacking counts as busy, not stuck
        z.atkCd--; if (z.atkCd > 0) return;
        z.atkCd = s.zombieAttackIntervalTicks;
        var victims = alive.filter(function (p) { return p.alive && p.f === z.f && p.x === z.x; }).sort(function (a, b) { return a.id - b.id; });
        var v = victims[0]; if (!v) return;
        if (self.rng.next() < s.zombieHitChance) {
          v.hp--; w.hits++;
          if (self.rng.next() < s.zombieBiteChanceOnHit && !v.bitten) { v.bitten = true; w.bites++; self._event('bitten', { id: v.id }); }
          if (v.hp <= 0) { v.alive = false; self._event('death', { id: v.id }); }
        }
        return;
      }
      z.moveAcc += s.zombieCellsPerSec * dt;
      while (z.moveAcc >= 1 - 1e-9) { z.moveAcc -= 1; if (!self._stepToward(z, zf)) break; }
    });
    // stuck check: alive, not arrived, no move for stuckRealSec
    var stuckTicks = Math.round(s.stuckRealSec * 1000 / s.tickRealMs);
    this.people.forEach(function (p) {
      if (p.alive && p.target && !p.arrived && self.tick - p.lastMoveTick > stuckTicks && !w.stuck.some(function (q) { return q.id === p.id; })) w.stuck.push({ id: p.id, why: 'no move', f: p.f, x: p.x });
    });
    this.zombies.forEach(function (z) {
      if (z.alive && self.tick - z.lastMoveTick > stuckTicks && !w.stuck.some(function (q) { return q.id === z.id; })) w.stuck.push({ id: z.id, why: 'zombie no move', f: z.f, x: z.x });
    });
    // end conditions
    var waveSec = (this.tick - w.startTick) * dt;
    var zAlive = this.zombies.some(function (z) { return z.alive; });
    if (w.spawned >= w.toSpawn && !zAlive) this._endWave('all zombies down');
    else if (s.c1WaveTimeLimitOn && waveSec >= s.c1WaveTimeLimitRealSec) this._endWave('C1 time limit');
    else if (!this.people.some(function (p) { return p.alive; })) this._endWave('base dies');
  };
  Base.prototype._endWave = function (reason) {
    var w = this.wave;
    w.over = true; w.endReason = reason; w.endTick = this.tick;
    var self = this;
    this.people.forEach(function (p) { if (p.alive && p.target && !p.arrived) w.late.push(p.id); p.target = null; });
    // C1: remaining zombies walk away (M1-B: removed at once; walk-away animation is P4 work)
    this.zombies = [];
    this._event('wave-end', { n: w.n, reason: reason, killed: w.killed, stuck: w.stuck.length, late: w.late.length, sec: (this.tick - w.startTick) * this.settings.tickRealMs / 1000 });
    this.lastWave = w; this.wave = null;
  };

  // ---- one fixed step of the whole base (every room, seen or not; drawing never touches this) ----
  Base.prototype.step = function () {
    var self = this, s = this.settings;
    var inWave = !!this.wave;
    // jobs (C12: work stops during a wave and carries on after)
    if (!(inWave && s.c12WorkStopsDuringWave)) {
      var finished = [];
      this.jobs.forEach(function (j) { j.done++; if (j.done >= j.need) finished.push(j); });
      finished.forEach(function (j) { self._finishJob(j); self.jobs.splice(self.jobs.indexOf(j), 1); });
    }
    // rooms work by shift (his Z9 rule)
    var sh = this.shift();
    this.rooms.forEach(function (r) {
      if (!r.specialists.length && !r.trackIdle) return;
      if (self.roomActiveFilter && !self.roomActiveFilter(r)) return; // TEST-ONLY mutation hook (null in the game); see RULE-D2 control
      var n = self.workersOnShift(r, sh);
      if (r.broken || n === 0) { r.idleTicks++; return; }
      r.workTicks++;
      r.output += (r.upgraded && n > 1) ? n * s.sameShiftOutputPerWorker : 1;
    });
    if (this.wave) this._waveStep();
    this.tick++;
    // day change: breakdown rolls for every room, on or off screen (his t4349u / t4350u)
    if (this.tick % this.ticksPerDay() === 0) {
      this.rooms.forEach(function (r) {
        if (!r.broken && self.rng.next() < s.breakdownOddsPerRoomPerDay) { r.broken = true; self._event('breakdown', { room: r.id, type: r.type }); }
      });
      // urgent (Eve ruling for M1-B) = broken rooms OR a wave still live at the day change. LATER: the job board urgent flag (Dynamics Lead).
      var urgent = this.rooms.filter(function (r) { return r.broken; }).length + (this.wave ? 1 : 0);
      this._event('day', { day: this.day() + 1, urgent: urgent });
    }
  };
  Base.prototype.breakRoom = function (room) { room.broken = true; this._event('breakdown', { room: room.id, type: room.type, scripted: true }); };

  // ---- canonical result hash ----
  Base.prototype.snapshot = function () {
    var cells = [];
    this.cells.forEach(function (c, k) { cells.push([k, c.t, c.room || 0, c.digging || 0]); });
    cells.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return {
      seed: this.seed, tick: this.tick, rng: this.rng.state, cells: cells,
      rooms: this.rooms.map(function (r) { return [r.id, r.type, r.f, r.x, r.w, r.broken, r.upgraded, r.output, r.idleTicks, r.workTicks]; }),
      jobs: this.jobs.map(function (j) { return [j.id, j.kind, j.f, j.x, j.done, j.need]; }),
      people: this.people.map(function (p) { return [p.id, p.f, p.x, p.armed, p.hp, p.alive, p.bitten, p.arrived]; }),
      zombies: this.zombies.map(function (z) { return [z.id, z.f, z.x, z.hp, z.alive]; }),
      log: this.log
    };
  };
  Base.prototype.resultHash = function () { return sha256(JSON.stringify(this.snapshot())); };

  // ---------- scripted wave scenario (used by tests and the in-page demo) ----------
  // Varies the layout per seed: digs, places a room, sometimes digs a 4th floor (no depth limit),
  // shuffles survivors and armed count, zombie count and entry side.
  function scriptedWaveScenario(seed, settings, stopAfterWaveTicks) {
    var base = new Base({ seed: seed, settings: settings });
    var rng = makeRng(seed * 7919 + 13);
    var sx = base.stairsX;
    // dig a few cells on floors 1-2 and place one room
    var f = rng.int(1, 2), dir = rng.next() < 0.5 ? -1 : 1, start = sx + dir * 5;
    for (var i = 0; i < 3; i++) base.dig(f, start + dir * i);
    if (rng.next() < 0.4) { // go deeper: floor 3 under the stair
      base.runTicks(base.ticksPerShift()); // let the first digs finish
      base.placeStairs(2, sx); // already stairs -> null, fine
      base.dig(3, sx);
    }
    base.runTicks(base.ticksPerShift());
    if (base.cell(3, sx).t === 'open') { base.placeStairs(3, sx); }
    var rx = dir < 0 ? start + dir * 2 : start;
    base.placeRoom('test room', f, rx, 2);
    base.runTicks(base.ticksPerShift());
    // survivors: random cells inside the base, random armed count
    var walk = [];
    base.cells.forEach(function (c, k) { if (c.t !== 'rock') { var p = k.split(','); walk.push([+p[0], +p[1]]); } });
    var armedN = rng.int(1, 4);
    base.people.forEach(function (p, idx) { var c = walk[rng.int(0, walk.length - 1)]; p.f = c[0]; p.x = c[1]; p.armed = idx < armedN; });
    var zN = rng.int(4, 14);
    var sides = ['left', 'right', 'both'][rng.int(0, 2)];
    base.startWave({ zombies: zN, sides: sides });
    var guard = 0, limit = Math.round(600 * 1000 / base.settings.tickRealMs);
    if (stopAfterWaveTicks != null) limit = stopAfterWaveTicks;
    while (base.wave && guard++ < limit) base.step();
    return base;
  }

  return { Base: Base, DEFAULT_SETTINGS: DEFAULT_SETTINGS, SETTING_INFO: SETTING_INFO, STARTING_ROOMS: STARTING_ROOMS,
    makeRng: makeRng, sha256: sha256, key: key, scriptedWaveScenario: scriptedWaveScenario,
    LABEL: 'M1-B r7 base test, box only, not the stack pick, grey placeholders' };
});
