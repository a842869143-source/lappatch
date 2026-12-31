'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const N=require('../skills/xqc-playtest/assets/notebook.js');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const game=k=>require('../skills/xqc-playtest/assets/games/'+k+'.js');
function storage(){
  const data=new Map();
  return {data,getItem:k=>data.get(k)??null,setItem:(k,x)=>data.set(k,x),removeItem:k=>data.delete(k)};
}
function state(g){
  return {suite:structuredClone(g.suite),selected:{...g.suite.trial},lock:[],frame:2,caseIndex:0,split:false,viewTrial:true};
}
test('Draft is per game, opt-out is honored and named copies are separate',()=>{
  const mem=storage(),g=game('duel'),data=state(g),opts={storage:mem};
  const b=N.book(g,opts);
  assert.equal(b.restore(),null);
  assert(!b.autosave({...data,temporary:true}));assert.equal(mem.data.size,0);
  assert(b.autosave(data));
  const id=b.save(data,'  开局  ');
  data.selected.cost=2;b.autosave(data);
  assert.equal(b.list()[0].title,'开局');
  assert.equal(b.list()[0].data.selected.cost,3);
  assert.equal(N.book(g,opts).restore().selected.cost,2);
  assert.equal(N.book(game('orbit'),opts).restore(),null);
  b.toggle(false);assert.equal(b.restore(),null);
  assert(!b.autosave(data));assert.equal(b.list().length,1);
  assert.equal(N.book(g,opts).enabled,false);
  b.remove(id);assert.deepEqual(b.list(),[]);
  b.toggle(true);assert(b.autosave(data));
  b.clearDraft();assert.equal(b.restore(),null);
});
test('A stale tab cannot silently replace the newer saved input',()=>{
  const g=game('jump'),opts={storage:storage()},a=N.book(g,opts),b=N.book(g,opts);
  const s=state(g);a.autosave(s);
  assert.throws(()=>b.autosave({...s,frame:5}),/conflict/);
  assert.equal(b.resume().frame,2);
  b.autosave({...s,frame:5});
  assert.equal(a.resume().frame,5);
  assert.throws(()=>a.save(s,' '));
  assert.throws(()=>a.save(s,'x'.repeat(49)));
});
test('Re-enabling autosave from an open dialog cannot authorize replacing another tab’s draft',()=>{
  const g=game('jump'),opts={storage:storage()},a=N.book(g,opts);
  a.toggle(false);
  const b=N.book(g,opts);
  assert(!b.enabled);
  a.toggle(true);a.autosave({...state(g),frame:50});
  assert.throws(()=>b.toggle(true),/conflict/);
  assert.throws(()=>b.autosave({...state(g),frame:45}),/conflict/);
  assert.equal(b.resume().frame,50);
});
test('Invalid checkpoints, unavailable storage, and quota errors preserve the last usable data',()=>{
  const g=game('jump'),mem=storage(),s=state(g);
  for(const change of [
    v=>v.caseIndex=7,v=>v.frame=-1,v=>v.selected.grace=11,v=>v.lock=['lift'],
    v=>v.suite.grid.lift.push(19),v=>v.suite.cases[0].events[0][1]='ignore',
    v=>v.suite.clock.hz=30,v=>v.suite.trial.lift=25,v=>v.suite.cases[0].steps=1000
  ]){
    const v=structuredClone(s);change(v);assert.throws(()=>N.restored(g,v));
  }
  const b=N.book(g,{storage:mem});
  mem.setItem(b.draftKey,'bad');
  assert.throws(()=>b.resume());assert.throws(()=>b.autosave(s));
  assert.equal(mem.getItem(b.draftKey),'bad');
  b.clearDraft();b.autosave(s);
  mem.setItem=()=>{throw Error('full')};
  assert.throws(()=>b.autosave({...s,frame:8}),/quota/);assert.equal(b.resume().frame,2);
  const blocked=N.book(g,{storage:null});
  assert.equal(blocked.restore(),null);assert(!blocked.autosave(s));assert.throws(()=>blocked.save(s,'One'));
});
test('Undo and redo restore complete snapshots. Creating a new branch discards only redo.',()=>{
  const j=N.journal();
  assert.equal(j.undo(0),null);
  for(let n=0;n<30;n++)j.mark(n);
  assert.equal(j.undo(30),29);assert.equal(j.undo(29),28);
  assert.equal(j.redo(28),29);
  j.mark(29);assert(!j.canRedo);
  const values=[];while(j.canUndo)values.push(j.undo(31));
  assert.equal(values.length,24);assert.equal(values.at(-1),6);
});
test('A takeover for every starter matches native state, including the exact boundary action and goal',()=>{
  for(const key of ['jump','orbit','duel','prism']){
    const g=game(key),s=g.suite;
    for(const row of s.cases){
      const states=[];
      R.trace(g,s.trial,row,states);
      for(const tick of [0,1,...row.events.map(e=>e[0]).filter(n=>n<row.steps),row.steps-1]){
        const result=N.branch(g,s.trial,row,tick);
        assert.deepEqual(result.state,states[tick]);
        assert.deepEqual(result.prefix,row.events.filter(e=>e[0]<=tick));
        assert.equal(result.role,row.role);assert.equal(result.seed,row.seed);
        assert.equal(result.steps,row.steps);assert.deepEqual(result.checks,row.checks);
      }
      assert.throws(()=>N.branch(g,s.trial,row,row.steps),/end/);
    }
  }
});
test('A discrete substitution preserves the other turns and cannot enroll a held-out sequence in tuning',()=>{
  const g=game('prism'),s=structuredClone(g.suite);
  const held=s.cases[2];s.cases[0].events=structuredClone(held.events);
  s.cases[0].events[2][2]=3;
  const original=JSON.stringify(s);
  const d=N.choices(s,0,2,[0,1,2,3].map(m=>['flip',m]));
  assert.equal(JSON.stringify(s),original);
  assert.equal(d.cases[1].role,'verify');
  assert.equal(d.cases[1].source,'generated');
  assert.equal(d.cases[3].id,s.cases[0].id);
  assert.deepEqual(d.cases[2].events.slice(0,2),held.events.slice(0,2));
  assert.equal(R.run(g,d).summary.count,4);
  const rows=N.choices(g.suite,2,0,[0,1,2,3].map(m=>['flip',m]));
  assert(rows.cases.every(c=>c.role==='verify'));
});

test('New starter settings take priority without destroying an older draft',()=>{
  const mem=storage(),gameA=game('orbit'),data=state(gameA);
  const a=N.book(gameA,{storage:mem});a.autosave(data);
  const newer={...gameA,suite:{...gameA.suite,trial:{cooldown:6,drain:20}}};
  const b=N.book(newer,{storage:mem});
  assert.throws(()=>b.restore(),/changed/);
  assert.throws(()=>b.toggle(true),/changed/);
  assert.throws(()=>b.autosave(state(newer)),/changed/);
  assert.deepEqual(b.resume(true).selected,data.selected);
  b.replaceDraft(state(newer));
  assert.equal(N.book(newer,{storage:mem}).restore().selected.cooldown,6);
  assert.throws(()=>a.clearDraft(),/conflict/);
  assert.throws(()=>a.toggle(false),/conflict/);
});
test('Recording a reserved seed cannot unlock it. Tuning routes cannot count as held-out evidence.',()=>{
  const farm=require('../examples/farm/suite.json');
  const recorded=R.recorder('spring',43);
  recorded.push(1,'sow');
  const held=R.preserveRole(farm,recorded.finish(1,[{id:'day',metric:'day',op:'eq',value:1,at:1}]));
  assert.equal(held.role,'verify');
  const batch=R.variants({...farm,cases:[...farm.cases,held]},{caseId:'dry-field',seeds:[42,43]});
  assert.equal(batch.skipped[0].reason,'holdout');
  const s=structuredClone(game('prism').suite);
  const mixed={...s.cases[0],id:'again',role:'verify'};
  assert.equal(N.preserveRole(s,mixed),null);
  assert.throws(()=>R.plan({...s,cases:[...s.cases,mixed]},{search:true}),/already used for tuning/);
  s.cases[2].events=structuredClone(s.cases[0].events);
  s.cases[2].events[0][2]=1;
  const alternatives=N.choices(s,2,0,[0,1,2,3].map(i=>['flip',i]));
  assert(!alternatives.cases.some(c=>R.sameRoute(c,s.cases[0])));
});
