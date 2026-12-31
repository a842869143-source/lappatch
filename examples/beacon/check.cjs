'use strict';
const assert = require('node:assert/strict');
const R = require('../../skills/xqc-playtest/scripts/replay.js');
const G = require('./game.js');
const suite = require('./suite.json');

const result = R.run(G, suite, {search:true});
assert.equal(result.search.tested, 12);
assert.equal(result.search.eligible, 7);
assert.deepEqual(result.search.best.params, G.defaults);
assert.deepEqual(result.summary, {count:19, before:8, after:19, gained:11, lost:0});
assert.deepEqual(result.tune, {count:11, before:6, after:11, gained:5, lost:0});
assert.deepEqual(result.verify, {count:8, before:2, after:8, gained:6, lost:0});
assert.equal(R.checkDefaults(G, R.simulate(G, R.plan(suite, {set:result.params}))), true);
console.log('Beacon Watch · 8/19 -> 19/19 | tune 11/11 | verify 8/8 | game defaults match');

// A higher firing rate can save the light while wasting ammunition.
const fast = R.run(G, suite, {set:{reload:7}});
assert.equal(fast.firstLoss.id, 'thrift');
assert.equal(fast.firstLoss.after, 100);
assert.equal(fast.summary.lost, 2);
assert.equal(fast.verify.lost, 1);

// Shift only the third Freeze. The game clock runs at 10 Hz, so four
// ticks either side cover ±0.4 seconds. The original replay counts once.
const batch = R.variants(suite, {
  caseId:'crossfire', event:10, offsets:[-4,-3,-2,-1,0,1,2,3,4]
});
const sweep = R.coverage(batch, R.run(G, batch.suite));
assert.deepEqual(sweep.summary, {count:9, passed:5, failed:4, lost:0, skipped:0});
assert.deepEqual(sweep.windows, [
  {seed:31, from:-4, to:-1, passed:false},
  {seed:31, from:0, to:4, passed:true}
]);
const extended = R.extend(suite, batch);
const tuned = R.run(G, extended, {search:true});
const experiment = tuned.search.best.params;
assert.deepEqual(experiment, {reload:7, arc:160});
assert.deepEqual(tuned.summary, {count:59, before:33, after:55, gained:22, lost:0});
assert.equal(tuned.search.best.summary.after, 59);
assert.equal(tuned.search.best.verify.after, 8);
console.log('Crossfire · 5/9 timings | base 10/120: 33/59 | shipped 8/120: 55/59 | experiment 7/160: 59/59');

// Recheck the candidate against shipped values on an additional seed.
// It saves two more ships from leaking, but exceeds the shot budget.
const extra = {...suite.cases.find(c => c.id === 'headland'), seed:95};
const budget = [G.defaults, experiment].map(params => {
  const end = R.trace(G, params, extra).at(-1);
  return [end.light, end.kills, end.shots];
});
assert.deepEqual(budget, [[4,23,99],[6,25,100]]);
console.log('Seed 95 · shipped -> experiment | light 4 -> 6 | shots 99 -> 100 (budget exceeded)');

// A separate robustness check. Keep the winning orders fixed, vary only
// ship departure times, and account for every vessel in every completed run.
function play(params, seed) {
  const scenario = suite.cases.find(c => c.id === 'headland');
  const s = G.reset(params, seed);
  let index = 0;
  for (let tick = 1; tick <= scenario.steps; tick++) {
    const orders = [];
    while (scenario.events[index]?.[0] === tick) orders.push(scenario.events[index++]);
    G.step(s, orders);
    assert.ok(s.coins >= 0 && s.light >= 0 && s.light <= G.LIGHT);
    assert.equal(s.invalid, 0);
  }
  assert.equal(index, scenario.events.length);
  if (s.phase === 'won') assert.equal(s.kills + s.breaches, 25);
  return Number(s.phase === 'won');
}
let before = 0, after = 0;
for (let seed = 0; seed < 100; seed++) {
  before += play(suite.base, seed);
  after += play(suite.trial, seed);
}
assert.deepEqual([before, after], [1, 100]);
console.log(`Headland · seeds 0–99 | wins ${before}/100 -> ${after}/100 | reload 7 loses two ammo checks`);
