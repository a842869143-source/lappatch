'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'../skills/xqc-playtest');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const script=path.join(root,'scripts','playtest.cjs');
const fixtures={
  jump:{grid:70,trial:[4,3],best:{grace:6,lift:12}},
  orbit:{grid:45,trial:[1,2],best:{cooldown:8,drain:20}},
  duel:{grid:15,trial:[2,2],best:{damage:5,cost:2}},
  prism:{grid:33,trial:[2,2],best:{flux:22,loss:1}}
};
const game=id=>require(path.join(root,'assets','games',id+'.js'));
for(const [id,expected] of Object.entries(fixtures)){
  test(id+' · replay twice, locate regressions and test a held-out solution',()=>{
    const g=game(id),s=g.suite;
    const saved=structuredClone(s);
    const p=R.plan(s,{search:true});
    const data=R.simulate(g,p);
    const report=R.score(p,data);
    assert.deepEqual(s,saved);
    assert.equal(R.checkDefaults(g,data),true);
    assert.deepEqual([report.summary.before,report.summary.after],expected.trial);
    assert.equal(report.search.tested,expected.grid);
    assert.deepEqual(report.search.best.params,expected.best);
    assert.ok(report.firstLoss && report.summary.gained && report.summary.lost);
    const final=R.run(g,s,{set:expected.best},data);
    assert.equal(final.summary.after,final.summary.count);
    assert.equal(final.verify.after,final.verify.count);
    assert.equal(final.summary.lost,0);
    assert.ok(final.verify.count>0);
    assert.throws(()=>R.checkDefaults(g,R.simulate(g,R.plan(s,{set:expected.best}))),/defaults differ/);
  });
}
test('A new board game accepts multiple actors, analog input, empty turns and a bounded numeric rule',()=>{
  const g={id:'glider',reset:(p,seed)=>({x:seed,total:0,wind:p.wind}),
    step(s,events){for(const [,verb,data] of events){
      if(verb==='angle')s.x+=data.dx+s.wind;
      if(verb==='cast')s.total+=data[0];
    }},
    observe:s=>({x:s.x,total:s.total})};
  const event={actor:2,dx:.3};
  const take=R.recorder('dawn',1);
  take.push(1,'angle',event);event.dx=33;
  take.push(1,'cast',[4,7]);take.push(3,'angle',{actor:1,dx:.2});
  const c=take.finish(3,[{id:'check',at:3,metric:'x',op:'near',value:1.7,tolerance:.001},
    {id:'pause',at:2,metric:'total',op:'eq',value:4}]);
  assert.equal(c.source,'recorded');
  assert.throws(()=>take.push(2,'x'));
  assert.throws(()=>take.finish(2,c.checks));
  const s={format:'lappatch-suite/1',game:g.id,clock:{unit:'turn'},base:{wind:0},trial:{wind:.1},grid:{},cases:[c]};
  const result=R.run(g,s);
  assert.equal(result.cases[0].firstChange,1);
  assert.equal(result.summary.after,2);
  assert.equal(result.summary.before,1);
  assert.equal(result.rows[0].id,'pause');
  assert.equal(result.rows[1].before,1.5);
});
test('near uses inclusive decimal endpoints without widening zero or large-number tolerances',()=>{
  const g={id:'edge',reset:p=>p,step(){},observe:p=>({x:p.x})};
  for(const [value,tolerance,edge,outside] of [
    [.7,.1,.8,.8000000000000002],[-.7,.1,-.8,-.8000000000000002],
    [7e-9,1e-9,8e-9,8.000000000000002e-9],[0,0,0,Number.MIN_VALUE],
    [Number.MAX_SAFE_INTEGER,1,Number.MAX_SAFE_INTEGER-1,Number.MAX_SAFE_INTEGER-2]
  ]){
    const c=R.recorder('sample',1).finish(1,[{id:'band',at:1,metric:'x',op:'near',value,tolerance}]);
    const result=R.run(g,{format:'lappatch-suite/1',game:g.id,clock:{unit:'turn'},grid:{},
      base:{x:edge},trial:{x:outside},cases:[c]});
    assert.deepEqual([result.summary.before,result.summary.after],[1,0]);
  }
});
test('A frozen build catches a code regression even for identical parameters',()=>{
  const g=game('duel'),s=structuredClone(g.suite);
  s.trial={...s.base};
  const p=R.plan(s),a=R.simulate(g,p);
  const b={...g,observe(state){return {...g.observe(state),spentTurn:true}}};
  assert.equal(R.run(b,s).summary.lost,0);
  const d=R.run(b,s,{},a);
  assert.equal(d.firstLoss.case,'counter');assert.equal(d.firstLoss.at,2);
  for(const field of ['game','clock','base','seed','events','checks']){
    const saved=structuredClone(a);
    const o=saved.plan.suite;
    if(field==='game')o.game='other';
    if(field==='clock')o.clock.unit='move';
    if(field==='base')o.base.damage++;
    if(field==='seed')o.cases[0].seed++;
    if(field==='events')o.cases[0].events[0][1]='guard';
    if(field==='checks')o.cases[0].checks[0].value=false;
    assert.throws(()=>R.run(b,s,{},saved));
  }
});
test('Reject drift, missing metrics, mismatched types, out-of-order traces and tampered plans',()=>{
  const g=game('prism'),p=R.plan(g.suite);
  const a=R.simulate(g,p);
  for(const alter of [
    b=>b.runs.pop(),b=>b.runs[1].traces[0].frames.pop(),
    b=>b.runs[1].traces.reverse(),b=>b.runs[0].traces[0].repeat[0].peak++,
    b=>b.runs[0].params.flux++,b=>b.plan.params[0].flux++,
    b=>b.plan.suite.cases[0].events[0][0]++,
    b=>b.runs[0].traces[0].frames[0].wat=Infinity,
    b=>{for(const k of ['frames','repeat'])delete b.runs[1].traces[0][k][3].lit},
    b=>{for(const k of ['frames','repeat'])b.runs[1].traces[0][k][3].lit=0}
  ]){const copy=structuredClone(a);alter(copy);assert.throws(()=>R.score(p,copy))}
  let calls=0;
  assert.throws(()=>R.run({...g,observe:s=>({...g.observe(s),calls:calls++})},g.suite),/Non-repeatable/);
  const corrupt=structuredClone(p);corrupt.params.push({});
  assert.throws(()=>R.validatePlan(corrupt));
});
test('Grid lock pins trial and search. No eligible setting returns null, not a relaxed goal',()=>{
  const g=game('jump');
  const locked=R.run(g,g.suite,{lock:['lift'],search:true});
  assert.equal(locked.params.lift,12);assert.equal(locked.search.tested,10);
  assert.equal(locked.search.best.params.lift,12);
  const closed=structuredClone(g.suite);
  closed.grid.lift=[14,15];
  const d=R.run(g,closed,{search:true});
  assert.equal(d.search.eligible,0);assert.equal(d.search.best,null);
  for(const options of [{set:{missing:1}},{set:{lift:11},lock:['lift']},{lock:['lift','lift']},{search:1},{lock:['constructor']}]){
    assert.throws(()=>R.run(g,g.suite,options));
  }
});
test('The held-out example can reject the winner but cannot choose its replacement',()=>{
  const g=game('duel');
  const s=structuredClone(g.suite);
  const v=s.cases.at(-1);
  v.checks=[{id:'preserve',metric:'enemy',at:6,op:'gte',value:1}];
  const d=R.run(g,s,{search:true});
  assert.deepEqual(d.search.best.params,fixtures.duel.best);
  assert.equal(d.search.best.verify.lost,1);
  assert.equal(d.search.best.tune.lost,0);
});
test('Bounded input reduction preserves the original newly lost check and real timestamps',()=>{
  const g=game('orbit'),s=structuredClone(g.suite);
  s.cases[1].events.push([71,'pulse',2]);
  const {suite,original,remaining,loss}=R.reduce(g,s);
  assert.ok(remaining<original);
  assert.equal(suite.cases[0].source,'generated');
  assert.equal(suite.cases[0].steps,67);
  assert.deepEqual(R.run(g,suite).firstLoss,loss);
  assert.equal(s.cases.length,3);
  assert.throws(()=>R.reduce(g,s,{set:fixtures.orbit.best}),/No newly/);
});
test('Invalid suite data is rejected before any game logic runs',()=>{
  const g=game('jump');
  for(const edit of [
    s=>s.cases[0].source='human',s=>s.cases[0].seed=NaN,s=>s.cases[0].id=s.cases[1].id,
    s=>s.cases[0].events[0][0]=0,s=>s.cases[0].events[0][0]=97,
    s=>s.cases[0].events[0].push({n:{x:0}}),s=>s.cases[0].events.push([1,'jump']),
    s=>s.cases[0].checks[0].metric='constructor',s=>s.cases[0].checks[0].op='lt',
    s=>s.cases[0].checks[0].value=null,s=>s.cases[0].checks[0].at=99,s=>s.clock.hz=0,
    s=>s.base.lift=Infinity,s=>s.trial.extra=0,s=>s.grid.lift=[11,11],s=>s.cases=[],
    s=>s.cases[0].checks[0].tolerance=0,s=>s.grid.grace=Array.from({length:99},(_,i)=>i),
    s=>s.cases[0].steps=11990,s=>s.script='./evil.js',s=>s.game='../bad',
    s=>s.clock.unit='turn',s=>s.cases[0].events.push([50,'jump',JSON.parse('{"__proto__":true}')])
  ]){
    const s=structuredClone(g.suite);edit(s);assert.throws(()=>R.plan(s,{search:true}));
  }
});
test('CLI tests the trial, preserves previous files and creates self-contained starters',()=>{
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'lappatch-test-'));
  try{
    function cli(args,code=0,cwd=scratch){
      const p=spawnSync(process.execPath,[script,...args],{encoding:'utf8',cwd});
      assert.equal(p.status,code,p.error?.message||p.stderr+' '+args.join(' '));return p;
    }
    const demo=JSON.parse(cli(['demo','duel','--strict','--search','--json'],1).stdout);
    assert.equal(demo.firstLoss.at,2);assert.equal(demo.search.best.summary.lost,0);
    cli(['demo','../bad'],2);cli(['demo','orbit','--search','--set','wat=2'],2);
    cli(['demo','jump','--set','grace=2','--lock','lift','--strict']);
    cli(['demo','jump','--set','grace=2','--lock','lift','--require-all'],1);
    cli(['init','my game','--game','duel']);
    cli(['init','my game','--game','orbit'],2);
    const cwd=path.join(scratch,'my game');
    assert.equal(require(path.join(cwd,'game.js')).id,'duel');
    const args=['run','suite.json','./game.js'];
    cli([...args,'--save','origin.json','--check-defaults'],0,cwd);
    const old=fs.readFileSync(path.join(cwd,'origin.json'));
    cli([...args,'--out','origin.json'],2,cwd);
    assert.deepEqual(old,fs.readFileSync(path.join(cwd,'origin.json')));
    cli([...args,'--set','cost=2','--set','damage=5','--check-defaults','--require-all'],0,cwd);
    const broken=['--set','cost=3','--set','damage=6'];
    cli([...args,...broken,'--check-defaults'],2,cwd);
    cli([...args,...broken,'--before','origin.json','--strict'],1,cwd);
    cli([...args,'--set','cost=2','--set','damage=5','--before','origin.json','--require-all'],0,cwd);
    const brief=cli([...args,...broken,'--markdown'],0,cwd);
    assert.match(brief.stdout,/lost/);
    cli(['plan','suite.json','--out','plan.json'],0,cwd);
    cli(['score','plan.json','origin.json','--strict'],0,cwd);
    cli(['reduce','suite.json','./game.js',...broken,'--out','smaller.json'],0,cwd);
    cli(['init','tools','--engine','javascript']);
    for(const item of ['panel.js','PANEL.md','PROTOCOL.md','replay.js','playtest.cjs'])
      assert.ok(fs.statSync(path.join(scratch,'tools',item)).size>0);
    for(const id of Object.keys(fixtures)){
      cli(['init',id,'--game',id]);
      const target=path.join(scratch,id);
      const model=require(path.join(target,'game.js'));
      const ready=JSON.parse(fs.readFileSync(path.join(target,'suite.json')));
      assert.deepEqual(model.suite,ready);
      assert.deepEqual(ready.base,fixtures[id].best);
      assert.deepEqual(ready.base,ready.trial);
      cli([...args,'--require-all','--check-defaults'],0,target);
    }
    for(const lang of ['python','godot','csharp']){
      cli(['init',lang,'--engine',lang]);
      const suite=JSON.parse(fs.readFileSync(path.join(scratch,lang,'suite.json')));
      assert.equal(R.plan(suite,{search:true}).params.length,26);
    }
  }finally{
    assert.equal(path.dirname(scratch),path.resolve(os.tmpdir()));
    assert.match(path.basename(scratch),/^lappatch-test-[a-zA-Z0-9]+$/);
    assert.equal(fs.lstatSync(scratch).isSymbolicLink(),false);
    fs.rmSync(scratch,{recursive:true,force:true});
  }
});
