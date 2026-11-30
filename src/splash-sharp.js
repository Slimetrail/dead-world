(function () {
  'use strict';
  function fit() {
    var sp = document.getElementById('slsplash'); if (!sp) return;
    var img = sp.querySelector('img'); if (!img || !img.naturalWidth) return;
    var dpr = window.devicePixelRatio || 1, W = window.innerWidth, H = window.innerHeight;
    var availW = (W - 16) * dpr, availH = (H - 96) * dpr, nw = img.naturalWidth, nh = img.naturalHeight, k = 1;
    while ((nw / k > availW || nh / k > availH) && k < 16) k++;
    var dw = Math.floor(nw / k), dh = Math.floor(nh / k);
    var left = Math.floor((W * dpr - dw) / 2), top = Math.floor((H * dpr - dh) / 2);
    var s = img.style;
    s.setProperty('left', (left / dpr) + 'px', 'important'); s.setProperty('top', (top / dpr) + 'px', 'important');
    s.setProperty('right', 'auto', 'important'); s.setProperty('bottom', 'auto', 'important');
    s.setProperty('width', (dw / dpr) + 'px', 'important'); s.setProperty('height', (dh / dpr) + 'px', 'important');
    s.setProperty('object-fit', 'fill', 'important'); s.setProperty('image-rendering', 'pixelated', 'important');
    window.DWSplashFit = { k: k, deviceW: dw, deviceH: dh, left: left, top: top, natural: nw + 'x' + nh };
  }
  function hook() {
    var sp = document.getElementById('slsplash'); if (!sp) return;
    var img = sp.querySelector('img');
    if (img.complete) fit(); else img.addEventListener('load', fit);
    window.addEventListener('resize', fit);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
})();

