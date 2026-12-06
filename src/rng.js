(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DWRng = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function seedFor(seed) { var s = seed >>> 0; return s === 0 ? 0x9E3779B9 : s; }
  function make(seed) {
    var s = seedFor(seed);
    function next() { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    return { getState: function () { return s; }, setState: function (v) { s = v >>> 0; }, next: next, int: function (n) { return Math.floor(next() * n); }, seed32: function () { return Math.floor(next() * 4294967296) >>> 0; } };
  }
  return { make: make, seedFor: seedFor };
});

