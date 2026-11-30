(function () {
  'use strict';
  var KEY = 'deadworld.layout';
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function get() { var v = saved(); return v === 'compact' ? 'compact' : 'classic'; }
  function apply(m) {
    var hud = document.getElementById('hud'), bar = document.getElementById('bottomBar'), clock = document.getElementById('clock');
    var btns = Array.prototype.slice.call(document.querySelectorAll('#hud > button, #bottomBar > button'));
    btns.sort(function (a, b) { return (+a.dataset.order) - (+b.dataset.order); });
    document.documentElement.classList.toggle('layout-compact', m === 'compact');
    document.documentElement.classList.toggle('layout-classic', m !== 'compact');
    btns.forEach(function (b) { if (m === 'compact') bar.appendChild(b); else hud.insertBefore(b, clock); });
    if (window.DWApp) { window.DWApp.resize(); window.DWApp.draw(); }
    return m;
  }
  function set(m) { m = m === 'compact' ? 'compact' : 'classic'; try { localStorage.setItem(KEY, m); } catch (e) {} return apply(m); }
  window.DWLayoutMode = { get: get, set: set, apply: apply, savedValue: saved };
  apply(get());
})();

