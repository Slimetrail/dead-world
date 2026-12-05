/* Dead World room art r4 (room-look-r4): every room type, the stairs/hall/dig cells, all survivor roles and the zombies as baked
 * Blender/Cycles art. Same look for all: clean quad meshes, UV unwrapped, PBR (CC0 textures + procedural), Cycles path tracing (no
 * denoiser), Cycles-baked AO, one key light from the upper left at 45 deg, the tilted isometric view (30 deg down, oblique so a room
 * front is EXACTLY its grid cell rectangle), and 3 parallax layers (back / mid / front) + a 12 fps loop layer ('fx').
 * People: per role and per zoom, idle / walk / work / carry / freak (zombies: zwalk / zbang), each rendered facing right AND left
 * (never mirrored, so the light stays upper left), true 1.75 m scale with the rooms, animated floor shadows in the frames.
 * Every image was rendered at its zoom's own pixel size and is drawn 1:1 at whole device pixels (no scaling, smoothing or filters).
 * Loading: one data-URL bundle per room kind per zoom and per role+anim per zoom, added by script tag on first need (works on file://).
 * Memory: only the current zoom's images are decoded; rooms and people each sit in an LRU with a byte cap; all bytes are counted.
 * API:
 *   DWRoomArtR4.covers(base, f, x) -> kind | null          which r4 kind draws this cell
 *   DWRoomArtR4.drawCells(ctx, base, zi, toScreen, view, tMs, G)   after the chunk pictures, before people
 *   DWRoomArtR4.drawFront(ctx, ...)                         after people: front layer (slab, pillars) + surface roof strips
 *   DWRoomArtR4.person(ctx, zi, role, anim, i, facing, footX, footY, weapon) -> true if drawn (false while loading)
 *   DWRoomArtR4.roleOf(p, idx), .frameOf(role, anim, ms, dist, zi), .bytes(zi), .stations(kind), .parallax
 */
(function () {
  'use strict';
  var A = window.DWRoomArtR4Atlas, ZN = ['overview', 'normal', 'close'], S = [32, 64, 128];
  var me = { focus: null, focusBox: null, parallax: { back: 0.06, mid: 0.03, front: 0 }, base: 'roomart-r4/', capMB: { bake: [1, 2, 2], rooms: [1, 2, 4], people: [2, 4, 8] }, stats: { loads: 0, evicts: 0, missing: 0 }, testHold: false }; // testHold: TEST ONLY, the cell-fit check holds room images while the app keeps drawing
  var store = {}, loading = {}, curZ = -1, frameNo = 0, waitN = 0;
  var lru = { bake: new Map(), rooms: new Map(), people: new Map() }, used = { bake: 0, rooms: 0, people: 0 };
  window.DWRoomArtR4 = me;
  // 0.10.1 (phone test, DOM leak): a bundle script is taken out of the page the moment it has run (or failed), and a bundle that has
  // already been loaded is kept (its strings, capped at RETAIN_MB (16) over all zooms, oldest first) so a zoom in/out no longer re-injects
  // and re-parses the same ~24 scripts and the page's node/listener count stays flat. The current zoom's bundles are never evicted.
  var files = {}, RETAIN_MB = 16, retained = 0, useNo = 0;
  me.put = function (z, key, obj) {
    (store[z] = store[z] || {})[key] = obj;
    var cs = document.currentScript, f = cs && cs.getAttribute('data-f'), F = f && files[f];
    if (F) { F.keys.push(key); var n = 0; Object.keys(obj).forEach(function (k) { n += String(obj[k]).length; }); F.bytes += n; retained += n; }
  };
  function evict() {
    if (retained <= RETAIN_MB * 1048576) return;
    Object.keys(files).sort(function (a, b) { return files[a].used - files[b].used; }).forEach(function (f) {
      var F = files[f]; if (retained <= RETAIN_MB * 1048576 || F.z === ZN[curZ] || !F.done) return;
      F.keys.forEach(function (k) { if (store[F.z]) delete store[F.z][k]; }); retained -= F.bytes; delete files[f]; delete loading[f]; me.stats.retainEvicts = (me.stats.retainEvicts || 0) + 1;
    });
  }
  me.retainedMB = function () { return +(retained / 1048576).toFixed(2); };
  function need(zi, file, key) {
    var z = ZN[zi];
    if (files[file]) files[file].used = ++useNo;
    if (store[z] && store[z][key]) return store[z][key];
    if (!loading[file]) {
      loading[file] = 1; files[file] = { z: z, keys: [], bytes: 0, used: ++useNo, done: false };
      var s = document.createElement('script'); s.src = file; s.setAttribute('data-f', file);
      s.onload = function () { files[file] && (files[file].done = true); s.onload = s.onerror = null; if (s.parentNode) s.parentNode.removeChild(s); evict(); };
      s.onerror = function () { me.stats.missing++; s.onload = s.onerror = null; if (s.parentNode) s.parentNode.removeChild(s); delete files[file]; }; // a missing file stays marked as asked (no retry loop)
      document.head.appendChild(s);
    }
    return null;
  }
  function switchZoom(zi) {
    if (curZ === zi) return; curZ = zi;
    ['bake', 'rooms', 'people'].forEach(function (k) { lru[k].forEach(function (e) { drop(e); }); lru[k].clear(); used[k] = 0; });
    evict(); // 0.10.1: other zooms' loaded bundles stay (capped, oldest go first) instead of being forgotten and re-injected on every zoom
  }
  function drop(e) { Object.keys(e.imgs).forEach(function (k) { e.imgs[k].src = ''; }); }
  // decoded images for one bundle (rooms: back/mid/front/fx; people: sheet), LRU by bytes
  function entry(kind, zi, file, key, bytes, only, storeKey) {
    switchZoom(zi);
    var m = lru[kind], e = m.get(key);
    if (e) { e.used = frameNo; m.delete(key); m.set(key, e); return e.ok ? e : null; }
    var data = need(zi, file, storeKey || key); if (!data) return null;
    // bake images are short-lived (decoded, painted into a chunk, freed 2 frames later): never decode more than the bake cap at once,
    // a chunk that finds no room waits (its r4wait list) and bakes a few frames later; this stops the burst when a whole screen bakes
    if (kind === 'bake' && used.bake > 0 && used.bake + bytes > me.capMB.bake[zi] * 1048576 && !me.testHold) { me.stats.bakeDeferred = (me.stats.bakeDeferred || 0) + 1; return null; }
    e = { imgs: {}, ok: false, bytes: bytes, n: 0, used: frameNo }; var keys = Object.keys(data).filter(function (k) { return !only || only.test(k); });
    keys.forEach(function (k) { var im = new Image(); im.onload = function () { if (++e.n === keys.length) e.ok = true; }; im.src = data[k]; e.imgs[k] = im; });
    m.set(key, e); used[kind] += bytes; me.stats.loads++;
    var cap = me.capMB[kind][zi] * 1048576;
    var k0 = kind, it = m.keys(), nx; while (used[kind] > cap && !(nx = it.next()).done) { var oe = m.get(nx.value); if (oe.used >= frameNo - 1 || (me.testHold && k0 !== 'people')) continue; drop(oe); used[kind] -= oe.bytes; m.delete(nx.value); me.stats.evicts++; }
    me.stats.overCap = Math.max(me.stats.overCap || 0, used[kind] - cap);
    return null;
  }
  // per frame: free every image not drawn lately (bake images 2 frames after their chunks baked; loops, fronts and people sheets
  // IDLE frames after they left the screen), then the least recently used ones while over the cap. Images in use stay.
  me.IDLE = 12;
  function trim() { ['bake', 'rooms', 'people'].forEach(function (k) { var m = lru[k], cap = me.capMB[k][curZ] * 1048576, idle = k === 'bake' ? 2 : me.IDLE, it = m.keys(), nx;
    while (!(nx = it.next()).done) { var oe = m.get(nx.value); if (me.testHold && k !== 'people') continue; var age = frameNo - oe.used;
      if (age > idle || (used[k] > cap && age > 1)) { drop(oe); used[k] -= oe.bytes; m.delete(nx.value); me.stats.evicts++; } } }); }
  me.pending = function () { return waitN; };
  me.debugLru = function () { var o = {}; Object.keys(lru).forEach(function (k) { o[k] = []; lru[k].forEach(function (e, key) { o[k].push([key, +(e.bytes / 1048576).toFixed(3), frameNo - e.used]); }); }); return o; };
  me.usedMB = function () { var o = {}; Object.keys(used).forEach(function (k) { o[k] = +(used[k] / 1048576).toFixed(2); o[k + 'N'] = lru[k].size; }); return o; };
  me.bytes = function (zi) { return curZ === zi ? used.bake + used.rooms + used.people : 0; };
  me.ready = function () { return !!A; };
  me.stations = function (kind) { return A.kinds[kind] && A.kinds[kind].stations; };
  // which r4 kind draws cell (f, x): a room (by type and width), stairs, an underground hall, a cell being dug
  function roomAt(base, f, x) { var c = base.cell(f, x); if (!c.room) return null; for (var i = 0; i < base.rooms.length; i++) { var r = base.rooms[i]; if (r.id === c.room) return r; } return null; }
  function kindFor(base, f, x) {
    if (f < 0) return null; var c = base.cell(f, x);
    if (c.digging) return f > 0 ? { kind: 'dig', x0: x, w: 1 } : null;
    if (c.t === 'room') { var r = roomAt(base, f, x); if (!r) return null; var K = A.kinds[r.type]; if (K && K.cells === r.w) return { kind: r.type, x0: r.x, w: r.w, room: r }; return null; }
    if (c.t === 'stairs') return { kind: 'stairs', x0: x, w: 1 };
    if (c.t === 'open' && f > 0) return { kind: !c.cleared && A.kinds.debris ? 'debris' : 'hall', x0: x, w: 1 };   // 0.11.0: open space not yet cleared is debris
    return null;
  }
  me.covers = function (base, f, x) { var k = kindFor(base, f, x); return k ? k.kind : null; };
  function frame12(tMs, n) { return ((Math.floor(tMs / (1000 / A.fps)) % n) + n) % n; } // never negative (cells left of x = 0)
  // the visible pieces: [{kind, f, x0, w, sx, sy, gw, gh, Z, e}]
  function pieces(base, zi, toScreen, view, G) {
    var z = S[zi] / 64, cw = G.cellPx * z, fh = G.floorPx * z, out = [], seen = {};
    var o = toScreen(0, G.skyPx), f0 = Math.max(0, Math.floor(-o[1] / fh)), f1 = Math.floor((view.h - o[1]) / fh), x0 = Math.floor(-o[0] / cw) - 3, x1 = Math.floor((view.w - o[0]) / cw);
    for (var f = f0; f <= f1; f++) for (var x = x0; x <= x1; x++) {
      var k = kindFor(base, f, x); if (!k) continue; var id = f + ':' + k.x0 + ':' + k.kind; if (seen[id]) continue; seen[id] = 1;
      if (me.focus && (f !== me.focus.f || k.x0 !== me.focus.x0)) continue; // zoomed into one room: only that room's close pictures
      var Z = A.kinds[k.kind].zooms[ZN[zi]]; if (!Z) continue;
      var xy = toScreen(k.x0 * G.cellPx, G.skyPx + f * G.floorPx), gw = Math.round(k.w * cw), M = me.CULL + Z.margin;
      if (xy[0] + gw + M < 0 || xy[0] - M > view.w || xy[1] + fh + me.CULL < 0 || xy[1] - me.CULL > view.h) continue; // only what is on screen (+ a small margin)
      out.push({ kind: k.kind, f: f, x0: k.x0, w: k.w, sx: xy[0], sy: xy[1], gw: Math.round(k.w * cw), gh: Math.round(fh), Z: Z });
    }
    return out;
  }
  me.CULL = 16; // px of margin around the screen for decoding (rooms and people)
  function off(k, d, mg) { return Math.max(-mg, Math.min(mg, -Math.round(k * d))); }
  function layer(ctx, e, Z, ln, x, y) { var L = Z.layers[ln]; if (!L) return; if (L.parts) { L.parts.forEach(function (q) { if (e.imgs[q.key]) ctx.drawImage(e.imgs[q.key], x + q.x, y + q.y); }); return; } if (e.imgs[ln]) ctx.drawImage(e.imgs[ln], x + L.x, y + L.y); }
  me.lastPieces = []; me.lastDrawn = 0;
  // Memory (phone budgets): the opaque back layer and the props layer are painted ONCE into look.js's chunk pictures when a chunk is
  // baked (bakeInto), so they need no live image afterwards (their decoded images sit in a small LRU only while chunks bake). Live
  // images per frame are only the 12 fps loops, the front layer (slab, trim, pillars) and the people. Parallax: the front layer moves
  // against the baked room (front offset = -mid factor x distance from the screen centre, clamped to the pillar margin).
  function file(zi, kind) { return me.base + ZN[zi] + '/' + kind.replace(/ /g, '-') + '.js'; }
  // back + props are stored one slice per cell; a chunk bake decodes only the cells it covers (key kind|bake|cell)
  function bakeBytes(Z, c) { var b = 0; ['back', 'mid'].forEach(function (k) { var L = Z.layers[k]; if (!L) return; if (L.slices) L.slices.forEach(function (q) { if (q.c === c) b += q.w * q.h * 4; }); else b += L.w * L.h * 4; }); return b; }
  var RX = {}; function rx(c) { return RX[c] || (RX[c] = new RegExp('^(back|mid)(_c' + c + ')?$')); }
  function liveBytes(Z) { var b = 0, F = Z.layers.front; if (F && F.parts) F.parts.forEach(function (q) { b += q.w * q.h * 4; }); if (Z.fx) b += Z.fx.sheet ? Z.fx.sheet[0] * Z.fx.sheet[1] * 4 : Z.fx.w * Z.fx.cols * Z.fx.h * Math.ceil(Z.fx.frames / Z.fx.cols) * 4; return b; }
  function bakeEntry(zi, kind, Z, c) { return entry('bake', zi, file(zi, kind), kind + '|bake|' + c, bakeBytes(Z, c), rx(c), kind); }
  function liveEntry(zi, kind, Z) { return entry('rooms', zi, file(zi, kind), kind + '|live', liveBytes(Z), /^(front\d|fx)$/, kind); }
  // the pieces (rooms / 1-cell kinds) that touch chunk (row, col) of zoom zi
  function chunkPieces(base, zi, wx0, wy0, wW, wH, G) {
    var out = [], seen = {}, f0 = Math.floor((wy0 - G.skyPx) / G.floorPx), f1 = Math.floor((wy0 + wH - 1 - G.skyPx) / G.floorPx), x0 = Math.floor(wx0 / G.cellPx), x1 = Math.floor((wx0 + wW - 1) / G.cellPx);
    for (var f = f0; f <= f1; f++) for (var x = x0; x <= x1; x++) { var k = kindFor(base, f, x); if (!k) continue; var c = x - k.x0, id = f + ':' + k.x0 + ':' + c + ':' + k.kind; if (seen[id]) continue; seen[id] = 1; out.push({ kind: k.kind, f: f, x0: k.x0, w: k.w, c: c, id: id }); }
    return out;
  }
  // paint back + mid of one piece at screen/canvas position (sx, sy), clipped to its exact cell rectangle
  function paintBaked(g, zi, p, sx, sy, gw, gh, e, Z, c) {
    var mg = Z.margin; g.save(); g.beginPath(); g.rect(sx, sy, gw, gh); g.clip(); g.imageSmoothingEnabled = false;
    ['back', 'mid'].forEach(function (ln) { var L = Z.layers[ln]; if (!L) return;
      if (L.slices) L.slices.forEach(function (q) { if (q.c === c && e.imgs[q.key]) g.drawImage(e.imgs[q.key], sx - mg + q.x, sy + q.y); });
      else layer(g, e, Z, ln, sx - mg, sy); });
    g.restore();
  }
  // called by look.js bakeChunk (identity transform, canvas = chunk at native px). Returns the ids still loading ([] = complete).
  me.bakeInto = function (g, base, zi, wx0, wy0, wW, wH, G) {
    if (!A) return []; var z = S[zi] / 64, wait = [];
    chunkPieces(base, zi, wx0, wy0, wW, wH, G).forEach(function (p) {
      var Z = A.kinds[p.kind].zooms[ZN[zi]]; if (!Z) return; var e = bakeEntry(zi, p.kind, Z, p.c); if (!e) { wait.push(p.id); return; }
      paintBaked(g, zi, p, Math.round((p.x0 * G.cellPx - wx0) * z), Math.round((G.skyPx + p.f * G.floorPx - wy0) * z), Math.round(p.w * G.cellPx * z), Math.round(G.floorPx * z), e, Z, p.c);
    });
    return wait;
  };
  // true when every piece a chunk was waiting for has its bake images ready (so the chunk should bake again); keeps them loading
  me.bakeReady = function (zi, ids) { var all = true; ids.forEach(function (id) { var q = id.split(':'), kind = q.slice(3).join(':'), Z = A.kinds[kind].zooms[ZN[zi]]; if (!bakeEntry(zi, kind, Z, +q[2])) all = false; }); return all; };
  me.drawCells = function (ctx, base, zi, toScreen, view, tMs, G) {
    if (!A) return 0; if (curZ === zi) trim(); frameNo++; me.vw = view.w; me.vh = view.h; me.focusBox = null; waitN = 0; var P = me.parallax, drawn = 0, list = pieces(base, zi, toScreen, view, G); me.lastPieces = list;
    if (me.focus && list.length) me.focusBox = [list[0].sx, list[0].sy, list[0].gw, list[0].gh]; // people are drawn only inside the zoomed room
    list.forEach(function (p) {
      var Z = p.Z, e = liveEntry(zi, p.kind, Z); p.e = e;
      if (!e) { waitN++; return; }
      var mg = Z.margin, d = p.sx + p.gw / 2 - view.w / 2; p.of = off(P.mid, d, mg);
      if (Z.fx && e.imgs.fx) { var F = Z.fx, i = frame12(tMs + p.x0 * 377 + p.f * 131, F.frames);
        ctx.save(); ctx.beginPath(); ctx.rect(p.sx, p.sy, p.gw, p.gh); ctx.clip(); ctx.imageSmoothingEnabled = false;
        var X = p.sx - mg + F.x, Y = p.sy + F.y;
        if (F.strips) F.strips[i].forEach(function (b) { ctx.drawImage(e.imgs.fx, b[0], b[1], b[4], b[5], X + b[2], Y + b[3], b[4], b[5]); }); // strips (exact pixels)
        else ctx.drawImage(e.imgs.fx, (i % F.cols) * F.w, Math.floor(i / F.cols) * F.h, F.w, F.h, X, Y, F.w, F.h);
        ctx.restore(); }
      drawn++;
    });
    me.lastDrawn = drawn; return drawn;
  };
  // TEST ONLY (cell-fit pixel check): the same painting the chunk bake does, straight onto a canvas, plus loops and front
  me.composite = function (ctx, base, zi, toScreen, view, tMs, G) {
    if (!A) return 0; var wait = 0;
    pieces(base, zi, toScreen, view, G).forEach(function (p) { for (var c = 0; c < p.w; c++) { var e = bakeEntry(zi, p.kind, p.Z, c); if (!e) { wait++; continue; } paintBaked(ctx, zi, p, p.sx, p.sy, p.gw, p.gh, e, p.Z, c); } });
    me.drawCells(ctx, base, zi, toScreen, view, tMs, G); me.drawFront(ctx, base, zi, view); return wait;
  };
  me.drawFront = function (ctx, base, zi, view) {
    if (!A) return 0; var n = 0;
    me.lastPieces.forEach(function (p) {
      var e = p.e; if (!e) return; var Z = p.Z, mg = Z.margin;
      ctx.save(); ctx.beginPath(); ctx.rect(p.sx, p.sy, p.gw, p.gh); ctx.clip(); ctx.imageSmoothingEnabled = false;
      layer(ctx, e, Z, 'front', p.sx - mg + (p.of || 0), p.sy);
      if (p.f === 0) { var rk = 'roof' + p.w, RZ = A.kinds[rk] && A.kinds[rk].zooms[ZN[zi]];
        if (RZ) { var re = entry('rooms', zi, file(zi, rk), rk + '|live', RZ.bytes_decoded, null, rk); if (re) layer(ctx, re, RZ, 'front', p.sx, p.sy); else waitN++; } }
      ctx.restore(); n++;
    });
    return n;
  };
  // ---- people ----
  var ROLE_BY_ROOM = { 'medical': 'doctor', 'biochemistry': 'scientist', 'engineering': 'engineer', 'fabrication': 'engineer', 'hydroponics': 'farmer', 'livestock': 'farmer',
    'armory': 'soldier', 'training': 'soldier', 'prison': 'soldier', 'torture': 'soldier', 'command center': 'operator', 'cafeteria': 'cook', 'power plant': 'mechanic',
    'quartermaster': 'quartermaster', 'storage': 'quartermaster' };
  var CIV = ['civilian_a', 'civilian_b', 'civilian_c'];
  me.ROLE_BY_ROOM = ROLE_BY_ROOM;
  me.roleOf = function (p) { return (p.specialty && ROLE_BY_ROOM[p.specialty]) || CIV[(p.id >>> 0) % 3]; };
  me.zombieRole = function (look) { var n = +(String(look || 'Z0').slice(1)) || 0; return 'zombie_' + (n % 4); };
  // frame index: walk-type anims lock to the distance walked (feet do not slide); the rest run at their own fps
  me.frameOf = function (role, anim, ms, dist, zi) {
    var R = A.people[role]; if (!R) return 0; var n = R.anims[anim] || 1;
    if (anim === 'walk' || anim === 'carry' || anim === 'zwalk') { var stridePx = R.stride_m * 64; return Math.floor(Math.max(0, dist) / (stridePx / n)) % n; }
    var fps = R.fps[anim] || 8; return Math.floor(Math.max(0, ms) / (1000 / fps)) % n;
  };
  me.person = function (ctx, zi, role, anim, i, facing, fx, fy, weapon) {
    if (!A) return false; var R = A.people[role]; if (!R) return false; var PZ = R.zooms[ZN[zi]]; if (!PZ) return false; var AN = PZ.anims[anim]; if (!AN) return false;
    var F = AN.facings[facing === -1 ? 'l' : 'r'], n0 = R.anims[anim], f0 = F.frames[i % n0], X0 = Math.round(fx - PZ.foot[0] + f0[2]), Y0 = Math.round(fy - PZ.foot[1] + f0[3]), C = me.CULL;
    var FB = me.focusBox; if (FB && (fx < FB[0] || fx > FB[0] + FB[2] || fy < FB[1] || fy > FB[1] + FB[3])) return true; // zoomed into one room: people outside it are not shown (nothing decoded)
    if (me.vw && (X0 + f0[4] + C < 0 || X0 - C > me.vw || Y0 + f0[5] + C < 0 || Y0 - C > me.vh)) return true; // off screen: nothing to draw, nothing decoded
    var e = entry('people', zi, me.base + F.file.replace(/^roomart-r4\//, ''), role + '|' + anim + '|' + (facing === -1 ? 'l' : 'r'), F.bytes_decoded); if (!e) { waitN++; return false; }
    var n = R.anims[anim], fr = F.frames[i % n]; // fr = [sheetX, sheetY, canvasX, canvasY, w, h, handX, handY]
    var x = Math.round(fx - PZ.foot[0] + fr[2]), y = Math.round(fy - PZ.foot[1] + fr[3]);
    if (fr[8]) fr[8].forEach(function (b) { ctx.drawImage(e.imgs.sheet, b[0], b[1], b[4], b[5], x + b[2], y + b[3], b[4], b[5]); }); // strips (exact pixels)
    else ctx.drawImage(e.imgs.sheet, fr[0], fr[1], fr[4], fr[5], x, y, fr[4], fr[5]);
    if (weapon) me.weapon(ctx, zi, weapon, facing, x + fr[6], y + fr[7]);
    return true;
  };
  me.weapon = function (ctx, zi, w, facing, hx, hy) {
    var WP = A.weapons && A.weapons.zooms[ZN[zi]]; if (!WP || !WP.items[w + (facing === -1 ? '_l' : '_r')]) return false;
    var it = WP.items[w + (facing === -1 ? '_l' : '_r')], e = entry('people', zi, me.base + WP.file.replace(/^roomart-r4\//, ''), 'weapons', WP.bytes_decoded); if (!e) return false;
    ctx.drawImage(e.imgs.sheet, it[0], it[1], it[2], it[3], Math.round(hx - it[4]), Math.round(hy - it[5]), it[2], it[3]); return true;
  };
})();
