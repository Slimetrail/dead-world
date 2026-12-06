(function () {
  'use strict';
  var L = window.DWLines, D = window.DWData, SF = function () { return window.DWSoundFlow || { creditsStart: function () {}, menuShown: function () {}, menuClosed: function () {} }; }, $ = function (id) { return document.getElementById(id); };
  var skip = !!(window.DWBoot && window.DWBoot.skipStart);
  var doneTimer = 0, st = skip ? 'play' : 'splash', panel = null, confirmNew = false, tut = null, log = [];
  function note(x) { log.push({ at: Math.round(performance.now()), what: x }); }
  function T(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function show(id, on) { var e = $(id); if (e) e.classList.toggle('open', !!on); }
  function setText() {
    T('mmTitle', L.menu.title); T('mmContinue', L.menu.cont); T('mmNew', L.menu.newGame); T('mmSettings', L.menu.settings); T('mmCredits', L.menu.credits); T('mmUpdate', L.update.item); T('mmUpdateNow', L.update.now); T('mmVersion', L.update.version.replace('{v}', window.DWPwa ? window.DWPwa.VERSION : '?'));
    T('setTitle', L.settings.title); T('setReplay', L.settings.replay); T('setBack', L.menu.back); T('crBack', L.menu.back); T('crTitle', L.credits.title);
    T('tcTitle', L.tutorialChoice.title); T('tcAsk', L.tutorialChoice.ask); T('tcPlay', L.tutorialChoice.play); T('tcSkip', L.tutorialChoice.skip);
    T('crFaith', L.credits.faith); T('tutSkip', L.tutorialButtons.skip); T('tutGot', L.tutorialButtons.gotIt); T('waveSign', L.waveSign);
    T('rpAdd', L.room.addWorker); T('rpClose', L.room.close); T('rpBuildRoom', L.roomBuild.room); T('rpStairs', L.roomBuild.stairs); T('gmBuild', L.gameMenu.build); T('gmClose', L.gameMenu.close);
    if (window.DWCredits) window.DWCredits.render($('crLines'));
    T('cpTitle', L.credits.title); T('cpFaith', L.credits.faith); T('cpCountLabel', L.credits.counter);
    if (window.DWCredits) { window.DWCredits.render($('cpLines'), null, true); }
    syncSettings();
  }
  function syncSettings() {
    var a = window.DWAudio; T('setSound', a && !a.soundOn ? L.settings.soundOff : L.settings.soundOn);
    var m = window.DWLayoutMode ? window.DWLayoutMode.get() : 'classic'; T('setLayout', m === 'compact' ? L.settings.layoutCompact : L.settings.layoutClassic);
  }
  function openMenu() {
    st = 'menu'; panel = null; confirmNew = false; T('mmMsg', ''); $('mmUpdateNow').hidden = true;
    $('mmContinue').hidden = !(window.DWApp && window.DWApp.hasSave());
    if (window.DWApp && window.DWApp.oldSaveNotice && window.DWApp.oldSaveNotice()) { T('mmMsg', L.menu.oldSave); note('old-save-notice'); }
    show('creditsPage', false); show('mainMenu', true); show('settingsPanel', false); show('creditsPanel', false); note('menu'); SF().menuShown();
  }
  function closeMenu() { show('mainMenu', false); show('settingsPanel', false); show('creditsPanel', false); panel = null; SF().menuClosed(); }
  function openPanel(id) { panel = id; show('settingsPanel', id === 'settingsPanel'); show('creditsPanel', id === 'creditsPanel'); syncSettings(); note(id); }

  var creditsTimer = 0, creditsT0 = 0;
  function startCredits() {
    st = 'credits'; creditsT0 = performance.now(); show('creditsPage', true); note('credits'); SF().creditsStart();
    var secs = D.v('credits.pageSec'), msps = D.v('engine.msPerSec'), n = $('cpCountN');
    function paint() { var left = Math.max(0, secs - (performance.now() - creditsT0) / msps); if (n) n.textContent = Math.ceil(left); }
    paint(); creditsTimer = setInterval(paint, D.v('audio.tickMs'));
    setTimeout(function () { clearInterval(creditsTimer); if (n) n.textContent = '0'; if (st === 'credits') openMenu(); }, secs * msps);
  }
  function play() { closeMenu(); show('tutChoice', false); st = 'play'; note('play'); }

  function tutSeen() { try { return localStorage.getItem('deadworld.tutDone') === '1' || localStorage.getItem('deadworld.tutSkipped') === '1'; } catch (e) { return false; } }
  function openChoice() { closeMenu(); st = 'choice'; show('tutChoice', true); note('tutorial-choice'); }
  function creditRows() { return window.DWCreditsData && window.DWCreditsData.rows ? window.DWCreditsData.rows : []; }

  var STEPS = ['room', 'assign', 'dig', 'build', 'wave'];
  function lineFor(id) { for (var i = 0; i < L.tutorial.length; i++) if (L.tutorial[i].id === id) return L.tutorial[i].text; return ''; }
  function startTutorial(why) {
    clearTimeout(doneTimer); $('tutSkip').hidden = false;
    closeMenu(); st = 'tutorial'; tut = { i: 0, why: why, cells: window.DWApp.tutorialCells() };
    show('tutorial', true); note('tutorial:' + why); stepIn();
  }
  function stepIn() {
    var id = STEPS[tut.i]; T('tutLine', lineFor(id)); $('tutGot').hidden = id !== 'wave'; show('waveSign', id === 'wave');
    var A = window.DWApp;
    if (id === 'room') { A.setMode(null); A.lookAt(0, 3); }
    if (id === 'dig' && tut.cells.dig) A.lookAt(tut.cells.dig.f, tut.cells.dig.x);
    if (id === 'build' && tut.cells.build) A.lookAt(tut.cells.build.f, tut.cells.build.x + 1);
    note('step:' + id);
  }
  function stepDone(id) {
    if (!tut || st !== 'tutorial' || STEPS[tut.i] !== id) return;
    tut.i++;
    if (id === 'assign') window.DWApp.closeRoomPanel();
    if (id === 'dig' || id === 'build') window.DWApp.setMode(null);
    if (tut.i >= STEPS.length) endTutorial('done'); else stepIn();
  }
  function endTutorial(how) {
    if (!tut) return;
    note('tutorial-end:' + how); tut = null; show('waveSign', false);
    try { localStorage.setItem('deadworld.tutDone', '1'); } catch (e) {}
    if (how === 'done') { T('tutLine', L.tutorialButtons.done); $('tutGot').hidden = true; $('tutSkip').hidden = true; show('tutRing', false); doneTimer = setTimeout(function () { show('tutorial', false); }, 1500); }
    else show('tutorial', false);
    st = 'play';
  }
  function leaveTutorial() { clearTimeout(doneTimer); note('tutorial-left: main menu'); tut = null; show('waveSign', false); show('tutorial', false); }
  function target() {
    if (!tut) return null;
    var id = STEPS[tut.i], A = window.DWApp, el;
    function elRect(e) { var r = e && e.getBoundingClientRect(); return r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null; }
    if (id === 'room') return A.roomRect(1);
    if (id === 'assign') { if (!A.roomPanelRoom) return A.roomRect(1); if (A.pickShift != null) return elRect(document.querySelector('#rpView .pickRow button')) || elRect($('rpView')); return A.rpTab === 'people' ? elRect($('rpAdd')) : elRect($('rpTab_people')); }
    function menuOr(bid) { return A.gameMenuOpen ? elRect($(bid)) : elRect($('menuBtn')); }
    if (id === 'dig') return A.mode !== 'dig' ? menuOr('bDig') : tut.cells.dig && A.screenRect(tut.cells.dig.f, tut.cells.dig.x, 1);
    if (id === 'build') return A.mode !== 'room' ? menuOr('bRoom') : tut.cells.build && A.screenRect(tut.cells.build.f, tut.cells.build.x, 2);
    if (id === 'wave') return elRect($('waveSign'));
    return el;
  }

  var boxKey = '';
  function obstacles(ring) {
    var out = [], ids = ['top', 'roomPanel', 'roomPicker', 'cellOffer', 'loadoutPanel', 'idCard', 'missionCard', 'gameMenu', 'waveSign', 'hud', 'warnBar', 'buildMsg'];
    ids.forEach(function (id) { var e = $(id); if (!e) return; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; var r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, id: id }); });
    if (ring) out.push({ left: ring.left - 8, top: ring.top - 8, right: ring.left + ring.width + 8, bottom: ring.top + ring.height + 8, id: 'target' });
    return out;
  }
  function overlap(a, b) { var w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > 0 && h > 0 ? w * h : 0; }
  function placeBox(box, ring) {
    var obs = obstacles(ring), key = obs.map(function (o) { return o.id + Math.round(o.left) + ',' + Math.round(o.top) + ',' + Math.round(o.right) + ',' + Math.round(o.bottom); }).join('|') + '#' + $('tutLine').textContent;
    if (key === boxKey) return; boxKey = key;
    var W = window.innerWidth, H = window.innerHeight, m = 8, mid = Math.round(H * 0.5);
    var cands = [{ b: m, l: m, r: m }, { b: m, l: m, w: Math.floor(W / 2) - m * 2 }, { b: m, r: m, w: Math.floor(W / 2) - m * 2 }, { t: mid, l: m, r: m }, { t: Math.round(H * 0.35), l: m, w: Math.floor(W / 2) - m * 2 }, { t: Math.round(H * 0.35), r: m, w: Math.floor(W / 2) - m * 2 }], best = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i]; box.style.left = c.l != null ? c.l + 'px' : 'auto'; box.style.right = c.r != null ? c.r + 'px' : 'auto'; box.style.top = c.t != null ? c.t + 'px' : 'auto'; box.style.bottom = c.b != null ? c.b + 'px' : 'auto'; box.style.width = c.w ? c.w + 'px' : 'auto';
      var rr = box.getBoundingClientRect(), box2 = { left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom }, tot = 0; obs.forEach(function (o) { tot += overlap(box2, o); });
      if (rr.top < 0 || rr.bottom > H) tot += 1e9; if (!best || tot < best.tot) best = { i: i, tot: tot }; if (tot === 0) break;
    }
    if (best.i !== i) { c = cands[best.i]; box.style.left = c.l != null ? c.l + 'px' : 'auto'; box.style.right = c.r != null ? c.r + 'px' : 'auto'; box.style.top = c.t != null ? c.t + 'px' : 'auto'; box.style.bottom = c.b != null ? c.b + 'px' : 'auto'; box.style.width = c.w ? c.w + 'px' : 'auto'; }
    box.dataset.spot = best.i; box.dataset.overlap = best.tot;
  }
  function placeRing() {
    var ring = $('tutRing'), box = $('tutBox');

    var paused = !!($('menu') && $('menu').classList.contains('open')); if ($('tutorial')) $('tutorial').classList.toggle('paused', paused); if (paused) { requestAnimationFrame(placeRing); return; }
    if (st === 'tutorial' && tut) {
      var r = target();
      if (r) { ring.style.left = (r.left - 4) + 'px'; ring.style.top = (r.top - 4) + 'px'; ring.style.width = (r.width + 8) + 'px'; ring.style.height = (r.height + 8) + 'px'; ring.classList.add('open'); }
      else ring.classList.remove('open');
      placeBox(box, r);
    }
    requestAnimationFrame(placeRing);
  }

  function wire() {
    setText();
    $('mmContinue').onclick = function () { var r = window.DWApp.continueGame(); note('continue:' + JSON.stringify(r)); play(); };
    $('mmNew').onclick = function () {
      if (window.DWApp.hasSave() && !confirmNew) { confirmNew = true; T('mmMsg', L.menu.replaceSave); return; }
      window.DWApp.newGame(); if (tutSeen()) { note('tutorial-skipped: saved'); play(); } else openChoice();
    };
    $('mmSettings').onclick = function () { openPanel('settingsPanel'); };

    $('mmUpdate').onclick = function () {
      var P = window.DWPwa; if (!P) return; T('mmMsg', L.update.checking); $('mmUpdateNow').hidden = true;
      P.check().then(function (r) { T('mmMsg', r.text); $('mmUpdateNow').hidden = r.kind !== 'newer'; note('update-check:' + r.kind); });
    };
    $('mmUpdateNow').onclick = function () {
      var P = window.DWPwa; if (!P) return; T('mmMsg', L.update.updating); $('mmUpdateNow').hidden = true; note('update-apply');
      P.apply().catch(function () { T('mmMsg', L.update.failed); });
    };
    $('mmCredits').onclick = function () { openPanel('creditsPanel'); };

    if ($('mmDemo')) $('mmDemo').onclick = function () { if (window.DWApp.loadDemo()) { note('demo'); play(); } };
    $('setBack').onclick = function () { openPanel(null); };
    $('crBack').onclick = function () { openPanel(null); };
    $('setSound').onclick = function () { var a = window.DWAudio; if (a) a.setSound(!a.soundOn); syncSettings(); };
    $('setLayout').onclick = function () { var L2 = window.DWLayoutMode; L2.set(L2.get() === 'compact' ? 'classic' : 'compact'); syncSettings(); };
    $('setReplay').onclick = function () {
      var A = window.DWApp;
      if (!A.gameActive) { if (A.hasSave()) A.continueGame(); else A.newGame(); }
      startTutorial('replay');
    };

    $('bMain').onclick = function () { if (st === 'play' || st === 'tutorial') { if (window.DWApp && window.DWApp.saveGame) window.DWApp.saveGame(); if (st === 'tutorial') leaveTutorial(); openMenu(); } };
    $('tutSkip').onclick = function () { endTutorial('skipped'); };
    $('tcPlay').onclick = function () { show('tutChoice', false); startTutorial('new game'); };
    $('tcSkip').onclick = function () { try { localStorage.setItem('deadworld.tutSkipped', '1'); localStorage.setItem('deadworld.tutDone', '1'); } catch (e) {} note('tutorial-skip-saved'); play(); };
    $('tutGot').onclick = function () { stepDone('wave'); };
    var A = window.DWApp;
    A.on('roomInfo', function () { stepDone('room'); });
    A.on('assign', function () { stepDone('assign'); });
    A.on('dig', function () { stepDone('dig'); });
    A.on('room', function () { stepDone('build'); });
    requestAnimationFrame(placeRing);
    if (skip) return;
    window.SlimeSplash.whenDone(function () { note('splash-fade'); if (creditRows().length) startCredits(); else { note('credits-skipped: no item needs attribution'); openMenu(); } });
  }
  window.DWStart = {
    holdsClock: function () { return st !== 'play'; },
    blocksInput: function () { return st === 'splash' || st === 'credits' || st === 'menu' || st === 'choice'; },
    state: function () { return st; }, panel: function () { return panel; }, step: function () { return tut ? STEPS[tut.i] : null; }, log: log,
    openMenu: openMenu, startTutorial: startTutorial, STEPS: STEPS
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();

