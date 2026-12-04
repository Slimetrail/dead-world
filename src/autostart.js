(function () {
  'use strict';
  if (window.DWBoot && window.DWBoot.skipStart) return;
  var D = window.DWData, tries = 0;
  function go() {
    var S = window.SlimeSplash; if (!S) return;
    if (S.state() !== 'wait') return;
    try { window.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch (e) {}
    if (window.DWSoundFlow) window.DWSoundFlow.preload();
    window.DWAutoStart.sent = (window.DWAutoStart.sent || 0) + 1;
    if (S.state() === 'wait' && ++tries < D.v('audio.autoStartTries')) setTimeout(go, D.v('audio.tickMs'));
  }
  window.DWAutoStart = { sent: 0 };
  if (D.v('page.autoStart')) go();
})();

