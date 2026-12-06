(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWLoadoutAnim = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var W = 157, H = 196, DIR = 'soldier-r6/anim/', IDLE_FRAMES = 36, IDLE_FPS = 12;
  function pad(n) { return ('000' + n).slice(-3); }
  function file(anim, i) { return DIR + (anim === 'phasein' ? 'phasein_game_' : anim === 'walk' ? 'walk_game_' : 'idle_game_') + pad(i) + '.png'; }
  function total() { var a = D.v('loadout.anim'); return a.phasein.ms + a.walk.ms; }

  function frameFor(ms) {
    var a = D.v('loadout.anim'); if (ms < 0) ms = 0;
    if (ms < a.phasein.ms) { var i = Math.min(a.phasein.frames - 1, Math.floor(ms / a.phasein.ms * a.phasein.frames)); return { anim: 'phasein', i: i, file: file('phasein', i) }; }
    var m = ms - a.phasein.ms;
    if (m < a.walk.ms) { var j = Math.min(a.walk.frames - 1, Math.floor(m / a.walk.ms * a.walk.frames)); return { anim: 'walk', i: j, file: file('walk', j) }; }
    var k = Math.floor((m - a.walk.ms) / 1000 * IDLE_FPS) % IDLE_FRAMES; return { anim: 'idle', i: k, file: file('idle', k) };
  }
  function allFiles() { var a = D.v('loadout.anim'), out = [], i; for (i = 0; i < a.phasein.frames; i++) out.push(file('phasein', i)); for (i = 0; i < a.walk.frames; i++) out.push(file('walk', i)); for (i = 0; i < IDLE_FRAMES; i++) out.push(file('idle', i)); return out; }

  var imgs = {};
  function preload() { if (typeof Image === 'undefined') return; allFiles().forEach(function (f) { if (!imgs[f]) { var im = new Image(); im.src = f; imgs[f] = im; } }); }
  function paint(canvas, ms, scale) {
    scale = Math.max(1, Math.floor(scale || 1)); var f = frameFor(ms), im = imgs[f.file]; if (canvas.width !== W * scale) { canvas.width = W * scale; canvas.height = H * scale; }
    var ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, 0, 0, W * scale, H * scale); return f;
  }
  return { W: W, H: H, IDLE_FRAMES: IDLE_FRAMES, IDLE_FPS: IDLE_FPS, file: file, frameFor: frameFor, allFiles: allFiles, total: total, preload: preload, paint: paint };
});

