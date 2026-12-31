'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const G = require('../examples/noodle/game.js');
const suite = require('../examples/noodle/suite.json');
const R = require('../skills/xqc-playtest/scripts/replay.js');
const Report = require('../skills/xqc-playtest/scripts/report.js');

test('Every night has distinct pickup times and all seven promised routes', () => {
  const seen = new Set();
  for (let seed=0;seed<6;seed++) {
    const s = G.reset({},seed);
    const cases = suite.cases.filter(c=>c.seed===seed);
    assert.equal(cases.length,7);
    assert.ok(cases.every(c=>c.role===(seed<2?'tune':'verify')));
    const order = [0,1,2].sort((a,b)=>s.targets[a]-s.targets[b]);
    assert.deepEqual(order.map(i=>s.targets[i]),[1,2,3]);
    seen.add(order.join(''));
    assert.deepEqual(cases[0].events,order.map((n,i)=>[i+1,'serve',n]));
    const expected = ['123','234','134','124'];
    for (const times of expected) {
      const match=cases.find(c=>JSON.stringify(c.events)===JSON.stringify(
        order.map((n,i)=>[Number(times[i]),'serve',n])));
      assert.ok(match,seed+' '+times);
      const base=R.trace(G,suite.base,match);
      const now=R.trace(G,{},match);
      assert.equal(base.at(-1).caught,times==='123');
      assert.equal(now.at(-1).caught,true);
      assert.equal(now.at(-1).earned,36);
      assert.equal(G.balanced(now),true);
    }
    const reverse=cases.find(c=>c.id.endsWith('-reverse'));
    assert.deepEqual(reverse.events.map(e=>e[2]),[...order].reverse());
    assert.equal(R.trace(G,{},reverse).at(-1).caught,false);
    assert.equal(R.trace(G,{grace:2},reverse).at(-1).caught,true);
    for (const key of ['-repeat','-post-sale']) assert.ok(cases.find(c=>c.id.endsWith(key)));
  }
  assert.equal(seen.size,6);
  assert.deepEqual(G.reset({},6).targets,G.reset().targets);
  assert.equal(suite.cases.length,42);
});

test('A single stove charges once, ignores extra presses and freezes after an early close', () => {
  const s = G.reset();
  G.step(s,[[1,'serve',0],[1,'serve',1],[1,'serve',0]],1);
  assert.deepEqual(G.observe(s),{paidMask:1,earned:9,caught:false,closed:false});
  assert.equal(G.available(s,0),false);
  G.step(s,[[2,'serve',0]],2);
  assert.equal(s.earned,9);
  G.step(s,[[3,'serve',1]],3);
  G.step(s,[[4,'serve',2]],4);
  assert.deepEqual(G.observe(s),{paidMask:7,earned:36,caught:true,closed:true});
  const frames=R.trace(G,{},suite.cases.find(c=>c.id==='s0-post-sale'));
  assert.deepEqual(frames[2],frames[3]);
  assert.equal(G.balanced(frames),true);
  for (const wrong of [{paidMask:1,earned:18},{paidMask:0,earned:0},{paidMask:7,earned:36}]) {
    assert.equal(G.balanced([frames[0],wrong]),false);
  }
  const closed=structuredClone(s);
  G.step(s,[[5,'serve',0]],5);
  assert.deepEqual(s,closed);
});

test('Invalid seeds, settings and commands fail before the till changes', () => {
  for (const seed of [-1,1.4,2**31,NaN,'1']) assert.throws(()=>G.reset({},seed),/seed/);
  for (const p of [{grace:-1},{grace:1.5},{grace:3},{grace:'1'},{price:1}])
    assert.throws(()=>G.reset(p),/grace/);
  const s=G.reset();
  for (const e of [[1,'serve',-1],[1,'serve',3],[1,'serve','1'],[1,'wait',1],[2,'wait'],[1,'buy',1]]) {
    assert.throws(()=>G.step(s,[[1,'serve',0],e],1),/action/);
    assert.deepEqual(s,G.reset());
  }
  assert.throws(()=>G.step(s,[],2),/turn/);
});

test('The same recorded shift shows how one minute saves the final ¥15', () => {
  const tape=R.recorder('midnight',0);
  for (const e of [[1,'serve',0],[2,'serve',1],[3,'wait'],[4,'serve',2]]) tape.push(...e);
  const route=tape.finish(4,[{id:'train',metric:'caught',at:4,op:'eq',value:true}]);
  const results=[0,1,2].map(grace=>R.trace(G,{grace},route).at(-1));
  assert.deepEqual(results.map(o=>[o.earned,o.caught]),[[21,false],[36,true],[36,true]]);
  const scripted=suite.cases.find(c=>c.id==='s0-perfect-e3-p1-s0');
  assert.deepEqual(R.trace(G,{},route),R.trace(G,{},scripted));
  const timing=R.variants(suite,{caseId:'s0-perfect',event:3,offsets:[-2,-1,0,1,2]});
  const coverage=R.coverage(timing,R.run(G,timing.suite));
  assert.deepEqual(coverage.summary,{count:3,passed:2,failed:1,lost:0,skipped:2});
  assert.deepEqual(coverage.skipped.map(s=>s.reason),['order','range']);
});

test('The report reproduces all 150 checks and identifies the six overgenerous settings losses', () => {
  const p=R.plan(suite,{search:true}), data=R.simulate(G,p);
  const result=R.score(p,data);
  assert.equal(R.checkDefaults(G,data),true);
  assert.deepEqual(result.summary,{count:150,before:114,after:150,gained:36,lost:0});
  assert.deepEqual(result.verify,{count:100,before:76,after:100,gained:24,lost:0});
  assert.deepEqual(result.search.best.params,{grace:1});
  const two=R.review(p,data).at(4);
  assert.equal(two.params.grace,2);
  assert.equal(two.verify.lost,4);
  assert.equal(two.summary.after,144);
  assert.equal(two.summary.lost,6);
  for (const lang of ['zh','en']) {
    const page=Report.html(data,{lang});
    const report=JSON.parse(/id="measurements">([^<]+)/.exec(page)[1]);
    assert.equal(report.cases.length,42);
    assert.equal(report.rules.length,150);
    assert.deepEqual(report.runs.map(r=>r.params.grace),[0,1,0,1,2]);
    assert.equal(report.cases.some(c=>c.source==='recorded'),false);
    assert.equal(page.includes('<script src='),false);
  }
});
