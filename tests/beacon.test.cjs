'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const R = require('../skills/xqc-playtest/scripts/replay.js');
const G = require('../examples/beacon/game.js');
const suite = require('../examples/beacon/suite.json');

test('Beacon Watch rejects bad settings and conserves gold across upgrades and refunds', () => {
  for (const params of [{reload:4.5}, {reload:3}, {reload:17}, {arc:39}, {arc:221}, {gold:99}]) {
    assert.throws(() => G.reset(params), /setting/);
  }
  assert.throws(() => G.reset({}, -1), /seed/);
  const s = G.reset();
  for (const site of [0, 6, 1.5, '1']) assert.throws(() => G.act(s, 'coil', site), /pier/);
  assert.throws(() => G.act(s, 'other', 1), /order/);
  assert.equal(G.act(s, 'launch'), 'empty');
  assert.equal(G.act(s, 'sell', 1), 'empty');
  for (const [name, spec] of Object.entries(G.towers)) {
    for (let i = 1; i <= G.piers.length; i++) {
      assert.equal(G.act(s, name, i), 'built');
      assert.equal(G.act(s, name, i), 'taken');
      const a = G.stats(s, s.towers[i - 1]);
      assert.equal(G.act(s, 'upgrade', i), 'upgraded');
      const b = G.stats(s, s.towers[i - 1]);
      assert.ok(b.damage > a.damage && b.range > a.range);
      assert.equal(G.act(s, 'upgrade', i), 'maximum');
      assert.equal(s.coins, G.START - spec.price - spec.upgrade);
      assert.equal(G.act(s, 'sell', i), 'sold');
      assert.deepEqual(s, G.reset());
    }
  }
  G.step(s, [[1,'cannon',1], [1,'cannon',2], [1,'coil',2], [1,'upgrade',2]]);
  assert.equal(s.coins, 0);
  assert.equal(s.invalid, 2);
  assert.equal(s.towers[1].kind, 'coil');
  assert.equal(s.age, 0);
  G.step(s, [[2,'launch'], [2,'sell',2], [2,'flare']]);
  assert.equal(s.invalid, 4);
  assert.equal(s.coins, 0);
  assert.equal(s.age, 1);
});

test('Freeze halts motion for 12 ticks, keeps towers firing and resets once a wave', () => {
  const states = [];
  R.trace(G, suite.trial, suite.cases.find(c => c.id === 'crossfire'), states);
  const stayed = states[62].ships.at(-1);
  for (let i = 63; i <= 74; i++) {
    const frame = states[i];
    assert.equal(frame.freeze, 74 - i);
    assert.equal(frame.ships.find(ship => ship.id === stayed.id).at, stayed.at);
    assert.equal(G.act(frame, 'flare'), 'wait');
  }
  assert.ok(states[74].shotsFired > states[62].shotsFired);
  assert.ok(states[75].ships.find(ship => ship.id === stayed.id).at > stayed.at);
  assert.equal(states[184].flare, true);
  const hits = states.flatMap(s => s.shots);
  assert.ok(hits.some(h => h.kind === 'coil' && h.points.length === 3));
  for (const shot of hits) {
    assert.ok(shot.points.length <= (shot.kind === 'coil' ? 3 : 1));
    const [x, y] = G.course[shot.points[0]];
    for (const at of shot.points) {
      const [a, b] = G.course[at];
      assert.ok(Math.hypot(a - x, b - y) <= suite.trial.arc);
    }
  }
});

test('The same orders and arrival times explain the first leak and the final result', () => {
  const c = suite.cases.find(c => c.id === 'headland');
  const base = R.trace(G, suite.base, c);
  const live = R.trace(G, {}, c);
  assert.deepEqual(live, R.trace(G, suite.trial, c));
  assert.equal(base.findIndex((a, i) => a.breaches !== live[i].breaches) + 1, 108);
  assert.equal(base[181].light, 5);
  assert.equal(live[181].light, 6);
  assert.equal(live[181].coins, 4);
  assert.equal(live[362].coins, 5);
  assert.equal(base.at(-1).phase, 'lost');
  assert.equal(live.at(-1).phase, 'won');
  assert.equal(live.at(-1).light, 5);
  assert.equal(live.at(-1).kills, 24);
  assert.equal(live.at(-1).shots, 98);
  for (const params of [suite.trial, suite.base]) {
    const continued = R.trace(G, params, {...c, steps:545, events:[...c.events, [545,'sell',4]]});
    assert.deepEqual(continued[544], continued[543]);
  }
});

test('Moving only the third Freeze exposes early misses and an extra-seed budget tradeoff', () => {
  const offsets = [-4,-3,-2,-1,0,1,2,3,4];
  const batch = R.variants(suite, {caseId:'crossfire', event:10, offsets});
  const final = batch.suite.cases.map(c => R.trace(G, {}, c).at(-1));
  assert.ok(final.every(run => run.phase === 'won' && run.invalid === 0));
  assert.deepEqual(final.map(run => run.kills), [23,23,23,23,24,24,24,24,24]);
  const sweep = R.coverage(batch, R.run(G, batch.suite));
  assert.deepEqual(sweep.summary, {count:9, passed:5, failed:4, lost:0, skipped:0});
  const expanded = R.extend(suite, batch);
  const result = R.run(G, expanded, {search:true});
  assert.equal(suite.cases.length, 4);
  assert.equal(expanded.cases.length, 12);
  assert.equal(result.summary.before, 33);
  assert.equal(result.summary.after, 55);
  assert.equal(result.search.best.summary.after, 59);
  assert.equal(result.search.best.verify.after, 8);
  assert.deepEqual(result.search.best.params, {reload:7, arc:160});
  const outside = {...suite.cases[0], seed:95};
  const before = R.trace(G, G.defaults, outside).at(-1);
  const after = R.trace(G, result.search.best.params, outside).at(-1);
  assert.deepEqual([before.kills, after.kills], [23, 25]);
  assert.deepEqual([before.shots, after.shots], [99, 100]);
});

test('Two held-out defenses cannot select a setting, even when their checks disagree', () => {
  const result = R.run(G, suite, {search:true});
  assert.equal(result.search.tested, 12);
  assert.equal(result.search.eligible, 7);
  assert.deepEqual(result.search.best.params, G.defaults);
  assert.deepEqual(result.summary, {count:19, before:8, after:19, gained:11, lost:0});
  const changed = structuredClone(suite);
  for (const c of changed.cases.filter(c => c.role === 'verify')) {
    c.checks = [{id:'invert', at:c.steps, metric:'phase', op:'eq', value:'lost'}];
  }
  const again = R.run(G, changed, {search:true}).search;
  assert.deepEqual(again.best.params, result.search.best.params);
  assert.deepEqual(again.best.tune, result.search.best.tune);
  assert.equal(again.best.verify.after, 0);
  assert.ok(again.best.verify.lost > 0);
  const fast = R.run(G, suite, {set:{reload:7}});
  assert.deepEqual(fast.rows.filter(r => r.was && !r.now).map(r => [r.case, r.id, r.after]),
    [['headland','thrift',100], ['late-tide','thrift',101]]);
});
