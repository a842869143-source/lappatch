"use strict";
const assert = require("node:assert/strict");
const {reset,command,step,observe} = require("./farm.cjs");
const {PassThrough} = require("node:stream");
const {playCLI} = require("./farm.cjs");
const suite = require("./suite.json");
const keys = {sow:"1",water:"2",harvest:"3",buy:"4",night:"5",retry:"r"};
const actions = Object.keys(keys);
for (const seed of [42,43]) {
  const c = suite.cases.find(x=>x.seed===seed);
  const initial = reset({},seed);
  assert.equal(initial.price,4);
  for (const price of [6,4]) {
    const start = reset({price},seed);
    const played = structuredClone(start);
    for (let i=1;i<=c.steps;i++) step(played,c.events.filter(e=>e[0]===i),i);
    const result = observe(played);
    assert.equal(result.bought, price===6 ? 4 : 3);
    assert.equal(result.grain,(price===6 ? 8 : 12) + seed%2);
    assert.equal(result.result,price===6 ? "lost":"won");
    const seen = new Set([JSON.stringify(start)]);
    const queue = [start];
    let repeat = 0, wins = 0, losses = 0, earliest = Infinity;
    for (const s of queue) {
      if (s.bought) earliest=Math.min(earliest,s.bought);
      if (s.result==="won") wins++;
      if (s.result==="lost") losses++;
      assert.equal(s.grain,seed%2+s.earned-(s.bought?price:0));
      assert.equal(s.fields.length, s.bought ? 2 : 1);
      assert.ok(s.grain>=0 && s.day<=6);
      for (const action of actions) {
        const child=structuredClone(s);
        command(child,action);
        if(action==="retry") assert.deepEqual(child,start);
        else if(s.result!=="playing") assert.deepEqual(child,s);
        else if(action==="harvest" && s.day===s.lastHarvest) {
          repeat++;
          assert.deepEqual(child,s);
        } else if(action==="harvest") {
          assert.equal(child.grain-s.grain,2*s.fields.filter(f=>f===3).length);
        }
        const key = JSON.stringify(child);
        if (!seen.has(key)) { seen.add(key); queue.push(child); }
      }
    }
    assert.equal(earliest,result.bought);
    assert.ok(repeat>0 && losses>0);
    assert.equal(wins>0,price===4);
    console.log({seed,price,earliest,grain:result.grain,end:result.result,reachable:seen.size,
      transitions:seen.size*actions.length,repeat,wins,losses});
  }
  const script = c.events.map(e=>keys[e[1]]).concat("r","5","5","5","5","5","5","r","x","q");
  const input = new PassThrough();
  let transcript = "";
  playCLI(seed,input,{write: line => transcript += line});
  input.end(script.join("\n")+"\n");
  assert.match(transcript,/今天已收过粮/);
  assert.match(transcript,/满仓过冬/);
  assert.match(transcript,/霜降封田/);
  assert.match(transcript,/已换开局/);
  assert.equal(transcript.split("新一轮开始。").length,3);
  assert.match(transcript,new RegExp("第 6/6 天 晴  \\|  粮仓 "+(12+seed%2)+"/10"));
  console.log("CLI OK",seed);
}

const R = require('../../skills/xqc-playtest/scripts/replay.js');
const game = require('./farm.cjs');
const baseline = R.simulate(game, R.plan(suite));
const grid = R.run(game, suite, {search:true});
assert.deepEqual(grid.search.best.params, {price:4});
const plan = R.plan(suite, {set:grid.search.best.params});
const data = R.simulate(game, plan);
const result = R.score(plan, data, baseline);
assert.deepEqual(result.summary, {count:45,before:37,after:45,gained:8,lost:0});
assert.deepEqual(result.verify, {count:24,before:20,after:24,gained:4,lost:0});
assert.equal(R.checkDefaults(game,data),true);
console.log('Game defaults match the tuned observations.');
