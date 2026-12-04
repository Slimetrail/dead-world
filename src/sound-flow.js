(function () {
  'use strict';
  var D = window.DWData, A = window.DWAudio, log = [], buf = {}, node = {}, t0 = null, menuAt = null, stingDone = false, timer = 0, stopped = false;
  var QUARTER = Math.PI / (1 + 1);
  function note(w) { log.push({ at: Math.round(performance.now()), what: w }); }
  function files() { return { bed: 'sound/dw-scr-credits_bed.ogg', menu: 'sound/dw-scr-menu_loop.ogg', sting: 'sound/dw-scr-logo_c.ogg' }; }
  function ctx() { return A && A.ctx ? A.ctx : null; }
  function running() { var c = ctx(); return !!(c && c.state === 'running' && A.soundOn); }
  function load(k) {
    var c = ctx(); if (!c || buf[k] !== undefined) return;
    buf[k] = null;
    try {
      fetch(files()[k]).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(function (b) {
        return new Promise(function (res, rej) { c.decodeAudioData(b, res, rej); });
      }).then(function (d) { buf[k] = d; note('loaded ' + k); }, function (e) { buf[k] = false; note('load failed ' + k + ': ' + String(e && e.message || e)); });
    } catch (e) { buf[k] = false; note('load failed ' + k); }
  }
  function mk(k, loop) {
    var c = ctx(); if (!c || !buf[k] || node[k]) return node[k] || null;
    var g = c.createGain(); g.gain.value = 0; g.connect(c.destination);
    var s = c.createBufferSource(); s.buffer = buf[k]; s.loop = !!loop; s.connect(g); s.start(0); node[k] = { g: g, s: s }; note('start ' + k + ' (context ' + c.state + ')'); return node[k];
  }
  function ms() { return D.v('engine.msPerSec'); }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function tick() {
    if (stopped) return; var now = performance.now(), c = ctx(); if (!c) return;
    var xs = D.v('audio.crossfadeStartMs'), xf = D.v('audio.crossfadeMs'), p = t0 == null ? 0 : clamp01((now - t0 - xs) / xf);
    var bedV = D.v('audio.vol.creditsBed'), menuV = D.v('audio.vol.menuLoop');
    if (t0 != null && menuAt == null) {
      mk('bed', true); if (p > 0) mk('menu', true);
      if (node.bed) node.bed.g.gain.value = bedV * Math.cos(p * QUARTER);
      if (node.menu) node.menu.g.gain.value = menuV * Math.sin(p * QUARTER);
    }
    if (menuAt != null) {
      mk('menu', true); if (node.bed) { node.bed.g.gain.value = 0; try { node.bed.s.stop(); } catch (e) {} node.bed = null; note('credits bed stopped'); }
      var since = now - menuAt, dm = D.v('audio.menuStingMs'), ramp = D.v('audio.menuDuckRampMs'), duck = D.v('audio.menuDuck'), lvl = 1;
      if (since < dm + ramp + ramp) { lvl = since < ramp ? 1 - (1 - duck) * clamp01(since / ramp) : since < dm + ramp ? duck : duck + (1 - duck) * clamp01((since - dm - ramp) / ramp); }
      if (node.menu) node.menu.g.gain.value = menuV * lvl * (menuHeld ? 0 : 1);
      if (!stingDone && since >= 0) {
        stingDone = true;
        if (D.v('audio.menuStingPlace') !== 'menu-shown') note('menu sting off: placement row is not menu-shown');
        else if (running() && buf.sting) { var g = c.createGain(); g.gain.value = D.v('audio.vol.menuSting'); g.connect(c.destination); var s = c.createBufferSource(); s.buffer = buf.sting; s.connect(g); s.start(0); note('menu sting ' + D.v('audio.menuStingId') + ' played'); }
        else note('menu sting SKIPPED: sound blocked or not loaded (context ' + (c.state) + ', loaded ' + !!buf.sting + ')');
      }
    }
  }
  var menuHeld = false;
  function startTimer() { if (!timer) timer = setInterval(tick, D.v('audio.tickMs')); }

  function preload() { load('bed'); load('menu'); load('sting'); }
  var API = {
    log: log, files: files, state: function () { var c = ctx(); return { context: c ? c.state : 'none', soundOn: !!(A && A.soundOn), loaded: { bed: !!buf.bed, menu: !!buf.menu, sting: !!buf.sting } }; },
    preload: preload, gains: function () { return { bed: node.bed ? node.bed.g.gain.value : null, menu: node.menu ? node.menu.g.gain.value : null }; },
    creditsStart: function () { t0 = performance.now(); note('credits screen shown: bed starts, crossfade begins at ' + D.v('audio.crossfadeStartMs') + ' ms'); preload(); startTimer(); tick(); },
    menuShown: function () { if (menuAt != null) { menuHeld = false; note('menu shown again: menu loop back (no second sting)'); tick(); return; } menuAt = performance.now(); note('menu shown'); preload(); startTimer(); tick(); },
    menuClosed: function () { menuHeld = true; note('menu closed: menu loop held at 0 (PROPOSED: the menu loop is silent while playing)'); tick(); },
    stop: function () { stopped = true; clearInterval(timer); timer = 0; }
  };
  window.DWSoundFlow = API;
})();

