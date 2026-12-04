(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js'), require('./names-data.js')); else root.DWNames = factory(root.DWData, root.DWRng, root.DWNamesData); })(typeof self !== 'undefined' ? self : this, function (D, Rng, N) {
  'use strict';
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function format(first, initial) { return first + ' ' + initial + '.'; }

  function generate(n, seed, taken) {
    var rng = Rng.make(seed + D.v('engine.salt.names')), used = {}, out = [], all = [N.male, N.female];
    (taken || []).forEach(function (x) { used[x] = true; });
    var guard = 0;
    while (out.length < n) {
      var list = all[rng.int(all.length)], nm = format(list[rng.int(list.length)], LETTERS.charAt(rng.int(LETTERS.length)));
      if (!used[nm] && !blockedShape(nm)) { used[nm] = true; out.push(nm); }
      if (++guard > n * D.v('name.list').male * all.length + 1) throw new Error('out of names');
    }
    return out;
  }

  function rename(text, takenByOthers) {
    if (!D.v('name.rename')) return { ok: false, why: 'renaming is off' };
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s) return { ok: false, why: 'empty' };
    if (/[\u0000-\u001f\u007f]/.test(s)) return { ok: false, why: 'control characters' };
    if (s.length > D.v('name.maxLen')) return { ok: false, why: 'too long' };
    if ((takenByOthers || []).indexOf(s) >= 0) return { ok: false, why: 'already used' };
    return { ok: true, name: s };
  }
  function blocked(first) { return N.blocklist.indexOf(String(first).toLowerCase()) >= 0; }
  function blockedShape(name) {
    if (D.v('name.blockFamousShapes') !== true) throw new Error('name.blockFamousShapes: only the blocked-shape list is built');
    return (N.shapeBlocklist || []).indexOf(name) >= 0;
  }
  return { generate: generate, rename: rename, format: format, blocked: blocked, blockedShape: blockedShape };
});

