(function () {
  'use strict';
  var VERSION = '0.13.4';
  var L = (window.DWLines && window.DWLines.update) || {};
  var reg = null, state = 'idle', remote = null, reloading = false, log = [];
  function note(x) { log.push({ at: Math.round(performance.now()), what: x }); }
  function fill(t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function newer(a, b) { var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; }
  var can = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
  if (can) {
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (r) { reg = r; note('registered'); }, function (e) { note('register failed: ' + e); });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (state !== 'applying' || reloading) return;
      reloading = true; note('reload'); location.reload();
    });
  }
  function waitInstalled(r) {
    return new Promise(function (res, rej) {
      if (r.waiting) return res(r.waiting);
      function watch(w) { w.addEventListener('statechange', function () { if (w.state === 'installed') res(w); if (w.state === 'redundant') rej(new Error('install failed')); }); }
      if (r.installing) watch(r.installing);
      r.addEventListener('updatefound', function () { watch(r.installing); });
      r.update().catch(rej);
    });
  }
  function check() {
    state = 'checking'; note('check');
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(function (j) {
      remote = String(j.version);
      if (newer(remote, VERSION)) { state = 'newer'; return { kind: 'newer', text: fill(L.newer, { have: VERSION, now: remote }) }; }
      state = 'idle'; return { kind: 'same', text: L.newest };
    }, function (e) { state = 'idle'; note('offline: ' + e); return { kind: 'offline', text: L.offline }; });
  }
  function apply() {
    if (!can) return Promise.reject(new Error('no service worker'));
    state = 'applying'; note('apply');
    return navigator.serviceWorker.getRegistration('./').then(function (r) { reg = r || reg; if (!reg) throw new Error('not registered'); return waitInstalled(reg); })
      .then(function (w) { note('waiting ready'); w.postMessage({ type: 'SKIP_WAITING' }); })
      .catch(function (e) { state = 'idle'; note('apply failed: ' + e); throw e; });
  }
  window.DWPwa = { VERSION: VERSION, check: check, apply: apply, log: log, get state() { return state; }, get updating() { return state === 'applying'; }, get remote() { return remote; }, supported: can };
})();

