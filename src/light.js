(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js')); else root.DWLight = factory(root.DWData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var LAYERS = ['lampCones', 'cyanGlow', 'haze'];
  var mask = null;
  function layers() { return LAYERS.slice(); }
  function ambient() { var e = D.peek('light.ambientFrom'); return { deg: e.v.deg, from: e.v.from, status: e.status, used: false }; }

  function visible(f, x) { return mask ? !!mask(f, x) : true; }
  function setMask(fn) { var e = D.peek('light.visibilityMask'); if (!e.active) throw new Error('light.visibilityMask is ' + e.status + ': phase 1 shows everything'); mask = fn; }
  return { layers: layers, ambient: ambient, visible: visible, setMask: setMask };
});

