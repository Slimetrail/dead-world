(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-table.js'), require('./rng.js')); else root.DWTribunal = factory(root.DWData, root.DWRng); })(typeof self !== 'undefined' ? self : this, function (D, Rng) {
  'use strict';
  function verdicts() { return D.v('tribunal.verdicts').slice(); }

  function pickJudges(people, accusedId, seed) {
    var rng = Rng.make(seed), pool = people.filter(function (p) { return p.alive && p.id !== accusedId && !p.mission; }), n = D.v('tribunal.judgeCount'), out = [];
    if (pool.length < n) return null;
    while (out.length < n) out.push(pool.splice(rng.int(pool.length), 1)[0].id);
    return out;
  }

  function decide(opts) {
    var vs = verdicts(); if (vs.indexOf(opts.verdict) < 0) throw new Error('unknown verdict ' + opts.verdict);
    var M = D.v('tribunal.moraleByVerdict'), res = { verdict: opts.verdict, moraleDelta: 0, overruled: 0, tyrannySteps: 0, judgesAsked: false };
    if (!opts.researched) return res;
    if (opts.skipJudges) { res.moraleDelta = D.v('tribunal.skipJudgesCost'); return res; }
    var votes = opts.judgeVotes || []; if (votes.length !== D.v('tribunal.judgeCount')) throw new Error('need one vote per judge');
    votes.forEach(function (x) { if (vs.indexOf(x) < 0) throw new Error('unknown judge vote ' + x); });
    res.judgesAsked = true;
    var split = votes.some(function (x) { return x !== votes[0]; }), against = !split && votes[0] !== opts.verdict;
    res.moraleDelta = split ? M.split : against ? M.against : M.agree;
    res.overruled = votes.filter(function (x) { return x !== opts.verdict; }).length;
    res.tyrannySteps = res.overruled * D.v('tyranny.judgeOverruled').stepsPerJudge;
    return res;
  }

  function effect(person, verdict) {
    if (verdict === 'letgo') { person.accused = false; person.backToWork = true; return { type: 'verdict', person: person.id, verdict: verdict, effect: 'back to work' }; }
    return { type: 'verdict', person: person.id, verdict: verdict, effect: verdict === 'kill' ? 'dies' : verdict === 'exile' ? 'exiled' : 'imprisoned' };
  }
  return { verdicts: verdicts, pickJudges: pickJudges, decide: decide, effect: effect };
});

