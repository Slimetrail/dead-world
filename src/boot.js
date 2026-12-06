(function () {
  'use strict';
  var qs = new URLSearchParams(document.documentElement.getAttribute('data-public') === '1' ? '' : location.search);
  var skip = qs.get('skipstart') === '1';
  var A = { ctx: null, state: 'none', error: null, unlockedBy: null, soundOn: true };
  try { A.soundOn = localStorage.getItem('deadworld.sound') !== 'off'; } catch (e) {}

  function onReal(e) {
    if (!e.isTrusted) return;
    try { if (A.soundOn && A.ctx && A.ctx.state !== 'running') { var r = A.ctx.resume(); A.state = A.ctx.state; if (r && r.then) r.then(function () { A.state = A.ctx.state; }, function (err) { A.state = 'blocked'; A.error = String(err); }); } } catch (err) { A.state = 'blocked'; A.error = String(err); }
    try { var S = window.SlimeSplash, au = S && S.audio && S.audio(); if (A.soundOn && au && au.paused && !au.ended && S.state && S.state() !== 'done' && !A.logoRetried) { A.logoRetried = true; var q = au.play(); if (q && q.catch) q.catch(function () {}); } } catch (err) {}
  }
  function unlock(e) {
    onReal(e);
    if (A.ctx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { A.state = 'unsupported'; return; }
      A.ctx = new AC(); A.unlockedBy = e.type;
      var p = A.soundOn ? A.ctx.resume() : A.ctx.suspend();
      A.state = A.ctx.state;
      if (p && p.then) p.then(function () { A.state = A.ctx.state; }, function (err) { A.state = 'blocked'; A.error = String(err); });
    } catch (err) { A.state = 'blocked'; A.error = String(err); }
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) { window.addEventListener(n, unlock, { capture: true, passive: true }); });
  A.setSound = function (on) {
    A.soundOn = !!on;
    try { localStorage.setItem('deadworld.sound', on ? 'on' : 'off'); } catch (e) {}
    if (A.ctx) { try { var p = on ? A.ctx.resume() : A.ctx.suspend(); if (p && p.then) p.then(function () { A.state = A.ctx.state; }, function () {}); } catch (e) {} }
  };
  window.DWAudio = A;
  window.DWBoot = { skipStart: skip };
  if (skip) {
    window.SlimeSplash = { open: function () { return false; }, state: function () { return 'done'; }, tappedAt: function () { return 0; }, fadedAt: function () { return 0; },
      audio: function () { return null; }, sound: false, HOLD_MS: 0, FADE_MS: 0, skipped: true, whenDone: function (fn) { fn(); } };
  }
})();

