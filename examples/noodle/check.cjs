'use strict';
const assert = require('node:assert/strict');
const R = require('../../skills/xqc-playtest/scripts/replay.js');
const G = require('./game.js');
const suite = require('./suite.json');

const data = R.simulate(G,R.plan(suite,{search:true}));
const result = R.score(data.plan,data);
assert.equal(R.checkDefaults(G,data),true);
assert.equal(suite.cases.length,42);
assert.deepEqual(result.summary,{count:150,before:114,after:150,gained:36,lost:0});
assert.deepEqual(result.tune,{count:50,before:38,after:50,gained:12,lost:0});
assert.deepEqual(result.verify,{count:100,before:76,after:100,gained:24,lost:0});
assert.deepEqual(result.search.best.params,G.defaults);
assert.equal(result.search.eligible,2);
assert.equal(result.search.tested,3);
for (const run of data.runs) {
  for (const trace of run.traces) assert.equal(G.balanced(trace.frames),true,trace.id);
}
const loose = R.run(G,suite,{set:{grace:2}});
assert.deepEqual(loose.summary,{count:150,before:114,after:144,gained:36,lost:6});
assert.equal(loose.verify.lost,4);
assert.deepEqual(loose.rows.filter(r=>r.was&&!r.now).map(r=>r.case),
  Array.from({length:6},(_,i)=>'s'+i+'-reverse'));
console.log('Midnight Noodles · 42 routes · 114/150 -> 150/150 · verify 100/100 · +2 loses six reverse-order checks');

// Enumerate every four-minute sequence. Per minute: empty, one serve, or an
// ordered pair of serves. Count post-close inputs too, to test terminal states.
// Keep prices and expected order independent of the game implementation.
const slots = [[],[0],[1],[2]];
for (let a=0;a<3;a++) for (let b=0;b<3;b++) slots.push([a,b]);
const tickets = ['012','021','102','201','120','210'];
const receipts = [0,9,12,21,15,24,27,36];
let total=0, before=0, after=0;
for (const [seed,queue] of tickets.entries()) {
  for (let n=0;n<slots.length**4;n++) {
    const old=G.reset({grace:0},seed), live=G.reset({},seed);
    let encoded=n;
    for (let minute=1;minute<=4;minute++) {
      const choice=slots[encoded%slots.length];
      encoded=Math.floor(encoded/slots.length);
      const events=choice.map(i=>[minute,'serve',i]);
      for (const state of [old,live]) {
        const {paidMask,closed,turn}=state;
        const ticket=choice[0];
        const timely=ticket!==undefined && minute<=queue.indexOf(String(ticket))+1+state.grace;
        const expected=timely&&!closed ? paidMask | (1<<ticket) : paidMask;
        G.step(state,events,minute);
        assert.equal(state.paidMask,expected);
        assert.equal(state.earned,receipts[expected]);
        assert.equal(state.closed,expected===7 || minute===4);
        assert.equal(state.turn,closed ? turn : minute);
      }
      assert.ok(old.earned<=live.earned);
      assert.equal(old.paidMask & live.paidMask,old.paidMask);
    }
    total++;
    before+=Number(G.observe(old).caught);
    after+=Number(G.observe(live).caught);
  }
}
assert.deepEqual([total,before,after],[171366,4992,29184]);
console.log('6 nights × 13^4 sequences · '+total+' checked · wins '+before+' -> '+after+' · no duplicate charges or lost wins');
