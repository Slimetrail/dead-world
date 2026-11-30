/* Dead World - M1-B r5 top ticker (his t4351u / t4352u), box only, not the stack pick, grey placeholders.
 * Driven only by the simulation's event log (base.log), so events in off-screen rooms count (t4349u / t4350u).
 * It never writes to the simulation and has its own line picker, so the sim's result hash does not depend on it.
 * Approved lines come from src/ticker-lines.js (generated from Eve-approved ticker-batch1-r3b.md, never retyped; sha 491493ad... unchanged in r3).
 * Mapping (TICKER-EVENTS-v4.md, sha256 0d3445bd...8cfc):
 *   TK-01  day start (base clock) with something urgent on the board  -> approved lines
 *   TK-01b day start with nothing urgent (and the game start)         -> approved lines
 *   TK-02  a level's dig order finishes (r3: the last running dig on that level opens), at most once per level per 2 min, {level} filled
 *   TK-03  a full base day in which no ticker line was put up          -> approved lines (shown at the day change, before the next opener)
 *   TK-04 build started, TK-05 build finished, TK-09 room breakdown, TK-14 wave over, TK-20 someone bitten,
 *   TK-26 died for good, TK-33 new floor reached -> NO approved lines yet: labelled PLACEHOLDER (or nothing if tickerShowPlaceholders=false)
 *   Sim events with no ticker id (dig-start, stairs-*, wave-start [TK-12 needs the alarm]) -> nothing.
 * Eve rulings (EVE-CHECK-M1B-r2):
 *   "Urgent" = broken rooms OR a wave still live at the day change (M1-B). LATER: the job board's urgent flag from Dynamics Lead.
 *   {level} = "Level N", surface = Level 0 (never dug, so never shown in TK-02).
 *   Q2: while a wave is live, no day opener is shown; an opener due during a wave is held until the wave ends. A neutral
 *       non-dialogue STATUS line replaces an opener that is up when the wave starts.
 *   Q3: waiting lines with the same id merge (newest kept; deaths/bites keep a count); at most tickerMaxWaiting wait;
 *       over the cap TK-02, TK-03, TK-05 drop first, then other placeholders; TK-26, TK-20 and the day opener never drop;
 *       a waiting line older than tickerMaxWaitRealSec drops, except deaths (TK-26).
 *   Q4: a day counts as quiet unless a line was actually put up that day, so with placeholders off a day with only
 *       unapproved events still gets TK-03.
 *   Hold = characters / 15 per s, at least 6 s, at most 9 s.
 * r4 (EVE-CHECK-M1B-r3):
 *   P1: ALL ticker time (queue ages, holds, the 60 s drop) runs on the BASE CLOCK (base.tick x tickRealMs), never on real
 *       time, so nothing ages while the menu is open or the tab is hidden. Bites (TK-20) are spared from the 60 s drop, like deaths (TK-26).
 *   P2: while a wave is live, every cheerful batch-1 line (TK-01, TK-01b, TK-02, TK-03) is HELD; one showing at wave start is
 *       swapped for the STATUS line; held TK-02/TK-03 drop after 60 s of base clock; the held opener is kept for after the wave;
 *       TK-03 is skipped at a day change during a wave (that day was not quiet).
 * r5 (EVE-CHECK-M1B-r4 R3): while a wave is live and nothing else is showing (strip empty), the strip shows the neutral
 *       STATUS line instead of being blank: at wave start when nothing is up, and in advance() whenever the strip is empty.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./ticker-lines.js'));
  else root.DWTicker = factory(root.DWTickerLines);
})(typeof self !== 'undefined' ? self : this, function (LINES) {
  'use strict';
  var PLACEHOLDER_IDS = { 'build-start': ['TK-04', 'Build started'], 'build-done': ['TK-05', 'Build finished'], 'breakdown': ['TK-09', 'Room breakdown'],
    'wave-end': ['TK-14', 'Wave over'], 'bitten': ['TK-20', 'Someone bitten'], 'death': ['TK-26', 'Died for good'] };
  var NEVER_DROP = { 'TK-26': 1, 'TK-20': 1, 'TK-01': 1, 'TK-01b': 1 };
  var DROP_FIRST = { 'TK-02': 1, 'TK-03': 1, 'TK-05': 1 };
  var CHEERFUL = { 'TK-01': 1, 'TK-01b': 1, 'TK-02': 1, 'TK-03': 1 };   // r4 P2: held while a wave is live
  var NO_AGE_DROP = { 'TK-26': 1, 'TK-20': 1 };                        // r4 P1: deaths and bites never age out
  var DEFAULTS = { holdMinSec: 6, holdMaxSec: 9, holdCharsPerSec: 15, maxWaiting: 4, maxWaitSec: 60, tk02GapSec: 120 };
  function levelName(f) { return 'Level ' + f; }
  function fill(text, vars) { return text.split('{level}').join(vars && vars.level != null ? vars.level : '{level}'); }
  function mergeKey(id) { return id === 'TK-01' || id === 'TK-01b' ? 'opener' : id; }
  function isOpener(m) { return m && (m.id === 'TK-01' || m.id === 'TK-01b'); }
  function isCheerful(m) { return !!(m && CHEERFUL[m.id]); }
  function statusLine(tick) { return { id: 'STATUS', text: 'STATUS: wave in progress', placeholder: false, status: true, tick: tick }; }
  function phText(id, name, extra, count) { return 'PLACEHOLDER (' + id + ' ' + name + (extra ? ', ' + extra : '') + (count > 1 ? ', x' + count : '') + '): no approved line yet'; }

  function Ticker(opts) {
    opts = opts || {};
    this.seed = opts.seed == null ? 1 : opts.seed;
    this.showPlaceholders = opts.showPlaceholders !== false;
    this.cfg = Object.assign({}, DEFAULTS, opts.cfg || {});
    this.logIndex = 0;
    this.count = {};            // per id: how many picked, for variant rotation
    this.linesToday = 0;        // lines put up since the day started (opener excluded) - Q4
    this.waveLive = false; this.held = []; // r4: cheerful lines held during a wave
    this.lastTk02Tick = {};     // per level
    this.out = [];              // every message put up, in order (before merge/cap/age)
    this.queue = [];            // waiting to roll in
    this.dropped = [];          // {msg, why}
    this.current = null; this.currentSince = 0;
  }
  Ticker.cfgFromSettings = function (s) {
    return { holdMinSec: s.tickerHoldMinRealSec, holdMaxSec: s.tickerHoldMaxRealSec, holdCharsPerSec: s.tickerHoldCharsPerSec,
      maxWaiting: s.tickerMaxWaiting, maxWaitSec: s.tickerMaxWaitRealSec, tk02GapSec: s.tickerTk02MinGapRealSec };
  };
  Ticker.prototype.holdMs = function (msg) {
    var c = this.cfg, sec = (msg && msg.text ? msg.text.length : 0) / c.holdCharsPerSec;
    return Math.round(Math.min(c.holdMaxSec, Math.max(c.holdMinSec, sec)) * 1000);
  };
  Ticker.prototype._pick = function (id, vars) {
    var arr = LINES.lines[id], c = this.count[id] = (this.count[id] || 0);
    var line = arr[(c + this.seed) % arr.length]; this.count[id] = c + 1;
    return { id: id, variant: id + '-' + line.n, template: line.text, text: fill(line.text, vars), placeholder: false, vars: vars || null, n: 1 };
  };
  Ticker.prototype._placeholder = function (id, name, extra) {
    return { id: id, name: name, extra: extra || null, variant: null, template: null, text: phText(id, name, extra, 1), placeholder: true, n: 1 };
  };
  Ticker.prototype._enqueue = function (msg, nowMs) {
    msg.queuedAt = nowMs;
    var k = mergeKey(msg.id), self = this;
    // merge: same id waiting -> keep the newest; deaths and bites keep a count so none is lost
    for (var i = this.queue.length - 1; i >= 0; i--) {
      var q = this.queue[i];
      if (mergeKey(q.id) === k) {
        this.queue.splice(i, 1);
        if (msg.placeholder) { msg.n = (q.n || 1) + 1; msg.text = phText(msg.id, msg.name, msg.extra, msg.n); }
        if (msg.id === 'TK-26' || msg.id === 'TK-20') msg.queuedAt = Math.min(msg.queuedAt, q.queuedAt); // keep the oldest time for age
        this.dropped.push({ msg: q, why: 'merged into newer ' + msg.id });
      }
    }
    this.queue.push(msg);
    // cap: drop the oldest low-priority lines first; never TK-26, TK-20 or the opener
    while (this.queue.length > this.cfg.maxWaiting) {
      var idx = -1;
      for (i = 0; i < this.queue.length; i++) if (DROP_FIRST[this.queue[i].id]) { idx = i; break; }
      if (idx < 0) for (i = 0; i < this.queue.length; i++) if (!NEVER_DROP[this.queue[i].id]) { idx = i; break; }
      if (idx < 0) break; // only protected kinds left (at most 3 after merging)
      self.dropped.push({ msg: this.queue[idx], why: 'over cap' }); this.queue.splice(idx, 1);
    }
  };
  Ticker.prototype._hold = function (msg, nowMs) {
    var k = mergeKey(msg.id), self = this;
    this.held = this.held.filter(function (h) { if (mergeKey(h.id) === k) { self.dropped.push({ msg: h, why: 'held; merged into newer ' + msg.id }); return false; } return true; });
    msg.heldAt = nowMs; this.held.push(msg);
  };
  Ticker.prototype._emit = function (msg, ev, nowMs, countsForDay) {
    msg.tick = ev.tick; msg.event = ev.type;
    if (msg.placeholder && !this.showPlaceholders) return false;
    if (countsForDay) this.linesToday++;
    this.out.push(msg);
    if (isCheerful(msg) && this.waveLive) { this._hold(msg, nowMs); return true; } // P2: hold cheerful lines until the wave ends
    this._enqueue(msg, nowMs);
    return true;
  };
  // Read every new sim event (on screen or not). r4 P1: time is ALWAYS base-clock ms (event tick x tickRealMs); no real time.
  Ticker.prototype.consume = function (base) {
    var log = base.log, tickMs = base.settings.tickRealMs;
    for (; this.logIndex < log.length; this.logIndex++) {
      var ev = log[this.logIndex], d = ev.data || {}, now = ev.tick * tickMs;
      if (ev.type === 'start') { this._emit(this._pick('TK-01b'), ev, now, false); continue; }
      if (ev.type === 'wave-start') {
        this.waveLive = true;
        var self = this;
        var moving = this.queue.filter(isCheerful);
        this.queue = this.queue.filter(function (q) { return !isCheerful(q); });
        moving.forEach(function (q) { self._hold(q, now); });
        if (!this.current || isCheerful(this.current)) { this.current = statusLine(ev.tick); this.currentSince = now; } // r5 R3: also when nothing is up
        continue;
      }
      if (ev.type === 'day') {
        if (this.linesToday === 0 && !this.waveLive) this._emit(this._pick('TK-03'), ev, now, false); // r4: no TK-03 if a wave is live at the day change
        this.linesToday = 0;
        this._emit(this._pick(d.urgent > 0 ? 'TK-01' : 'TK-01b'), ev, now, false);
        continue;
      }
      if (ev.type === 'dig-done') {
        var gap = Math.round(this.cfg.tk02GapSec * 1000 / tickMs), last = this.lastTk02Tick[d.f];
        if ((d.moreDigsOnLevel || 0) === 0 && (last == null || ev.tick - last >= gap)) {
          this.lastTk02Tick[d.f] = ev.tick;
          this._emit(this._pick('TK-02', { level: levelName(d.f) }), ev, now, true);
        }
        if (d.newDeepest) this._emit(this._placeholder('TK-33', 'New floor reached', levelName(d.f)), ev, now, true);
        continue;
      }
      var ph = PLACEHOLDER_IDS[ev.type];
      if (ph) this._emit(this._placeholder(ph[0], ph[1]), ev, now, true);
      if (ev.type === 'wave-end') {
        this.waveLive = false;
        if (this.current && this.current.status) this.current = null;
        var held = this.held; this.held = [];
        var self2 = this; held.forEach(function (h) { self2._enqueue(h, h.queuedAt != null ? h.queuedAt : h.heldAt); }); // keep their age; the age rule still applies
      }
    }
  };
  // Whole-line roll: a line is shown in full for its hold time, then the next whole line replaces it. Never cut.
  // r4 P1: nowMs MUST be base-clock ms (base.tick x tickRealMs), so the ticker pauses with the base.
  Ticker.prototype.advance = function (nowMs) {
    var self = this, maxAge = this.cfg.maxWaitSec * 1000;
    this.queue = this.queue.filter(function (q) { if (!NO_AGE_DROP[q.id] && !isOpener(q) && nowMs - q.queuedAt > maxAge) { self.dropped.push({ msg: q, why: 'older than ' + self.cfg.maxWaitSec + ' s (base clock)' }); return false; } return true; });
    // held TK-02/TK-03 drop after 60 s of base clock; the held opener waits for the wave to end
    this.held = this.held.filter(function (h) { if (!isOpener(h) && nowMs - h.heldAt > maxAge) { self.dropped.push({ msg: h, why: 'held > ' + self.cfg.maxWaitSec + ' s (base clock)' }); return false; } return true; });
    if (this.current && !this.current.status && nowMs - this.currentSince < this.holdMs(this.current)) return false;
    var self3 = this;
    function statusIfEmpty() { if (self3.waveLive && !self3.current) { self3.current = statusLine(null); self3.currentSince = nowMs; return true; } return false; } // r5 R3
    if (!this.queue.length) return statusIfEmpty();
    if (this.waveLive) { // P2: never put a cheerful line up during a wave
      for (var i = 0; i < this.queue.length; i++) if (!isCheerful(this.queue[i])) break;
      if (i === this.queue.length) return statusIfEmpty();
      this.current = this.queue.splice(i, 1)[0];
    } else this.current = this.queue.shift();
    this.currentSince = nowMs; return true;
  };
  return { Ticker: Ticker, LINES: LINES, levelName: levelName, fill: fill, PLACEHOLDER_IDS: PLACEHOLDER_IDS, NEVER_DROP: NEVER_DROP, DROP_FIRST: DROP_FIRST, CHEERFUL: CHEERFUL, NO_AGE_DROP: NO_AGE_DROP, DEFAULTS: DEFAULTS };
});
