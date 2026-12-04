(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.DWScenes = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PARTS = ['enter', 'exit', 'draw', 'input'];
  function Registry() { this.scenes = {}; this.cur = null; this.trail = []; }
  Registry.prototype.register = function (name, s) {
    if (!name || typeof name !== 'string') throw new Error('scene needs a name');
    PARTS.forEach(function (k) { if (!s || typeof s[k] !== 'function') throw new Error('scene ' + name + ' has no ' + k + '()'); });
    if (this.scenes[name]) throw new Error('scene ' + name + ' is already registered'); this.scenes[name] = s; return this;
  };
  Registry.prototype.has = function (name) { return !!this.scenes[name]; };
  Registry.prototype.names = function () { return Object.keys(this.scenes); };
  Registry.prototype.current = function () { return this.cur; };
  Registry.prototype.go = function (name, arg) {
    var s = this.scenes[name]; if (!s) throw new Error('no scene ' + name);
    if (this.cur) { this.scenes[this.cur].exit(name); this.trail.push({ exit: this.cur }); }
    var from = this.cur; this.cur = name; this.trail.push({ enter: name }); s.enter(arg, from); return name;
  };
  Registry.prototype.draw = function (a, b) { if (this.cur) this.scenes[this.cur].draw(a, b); };
  Registry.prototype.input = function (ev) { return this.cur ? this.scenes[this.cur].input(ev) : false; };
  return { Registry: Registry, PARTS: PARTS };
});

