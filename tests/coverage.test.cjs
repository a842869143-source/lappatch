'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../skills/xqc-playtest');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const script=path.join(root,'scripts','playtest.cjs');
const game=id=>require(path.join(root,'assets','games',id+'.js'));
const around=[-2,-1,0,1,2];
const burst={caseId:'burst',event:2,offsets:around};
function sample(){
  return {format:'lappatch-suite/1',game:'coop',clock:{unit:'tick',hz:30},base:{},trial:{},grid:{},
    cases:[{id:'cross',seed:13,steps:10,source:'recorded',events:[
      [2,'open',{actor:1,dx:-0.5}],[5,'motion',[3,-2]],[6,'close',{actor:2}]],
      checks:[{id:'single',at:7,metric:'rewards',op:'eq',value:1}]}]};
}

test('A passing shooter is brittle at ±1 frame. Extending the suite finds a stable correction.',()=>{
  const g=game('orbit'),source=structuredClone(g.suite);
  const initial=R.run(g,source,{search:true}).search.best;
  assert.deepEqual(initial.params,{cooldown:8,drain:20});
  assert.equal(initial.summary.after,4);assert.equal(initial.summary.count,4);
  const batch=R.variants(source,burst);
  const first=R.coverage(batch,R.run(g,batch.suite,{set:initial.params}));
  assert.deepEqual(first.summary,{count:5,passed:1,failed:4,lost:0,skipped:0});
  assert.deepEqual(first.windows,[
    {seed:21,from:-2,to:-1,passed:false},{seed:21,from:0,to:0,passed:true},
    {seed:21,from:1,to:2,passed:false}
  ]);
  assert.equal(first.firstMiss.id,'wave');assert.equal(first.firstMiss.at,62);
  assert.equal(first.firstLoss,null);
  const merged=R.extend(source,batch);
  assert.equal(merged.cases.length,7);
  assert.deepEqual(merged.cases.slice(0,source.cases.length),source.cases);
  assert.deepEqual(R.extend(merged,batch),merged);
  // Adopting the generated cases must not invalidate an earlier frozen sweep.
  const repeated=R.variants(merged,burst);
  assert.deepEqual(repeated,batch);
  const old=R.simulate(g,R.plan(batch.suite));
  assert.equal(R.run(g,repeated.suite,{},old).baseline,'frozen');
  for(const [cooldown,timings,checks] of [[8,1,4],[7,3,8],[6,5,12]]){
    const options={set:{cooldown},lock:['drain']};
    const full=R.run(g,merged,options);
    assert.equal(full.summary.after,checks);
    assert.equal(full.rows.find(row=>row.id==='reserve').after,78);
    assert.equal(R.coverage(batch,R.run(g,batch.suite,options)).summary.passed,timings);
  }
  const best=R.run(g,merged,{search:true}).search.best;
  assert.deepEqual(best.params,{cooldown:6,drain:20});
  assert.equal(best.summary.after,12);assert.equal(best.summary.count,12);
  assert.equal(best.verify.after,1);assert.equal(best.verify.lost,0);
  const second=R.coverage(batch,R.run(g,batch.suite,{set:best.params}));
  assert.deepEqual(second.windows,[{seed:21,from:-2,to:2,passed:true}]);
  assert.equal(second.summary.passed,5);
  assert.equal(R.run(g,source,{set:best.params}).summary.after,4);
  assert.deepEqual(source,g.suite);
});

test('Single and grouped shifts preserve timestamps of checks, action order, payloads and source',()=>{
  const original=sample();
  const one=R.variants(original,{caseId:'cross',event:2,offsets:[3,-3,-4,0,1],seeds:[19,13]});
  assert.deepEqual(one.offsets,[-4,-3,0,1,3]);assert.deepEqual(one.seeds,[13,19]);
  assert.equal(one.points.length,6);
  assert.deepEqual(one.skipped,[
    {seed:13,offset:-4,reason:'order'},{seed:13,offset:3,reason:'order'},
    {seed:19,offset:-4,reason:'order'},{seed:19,offset:3,reason:'order'}
  ]);
  const [early,control,late,,otherSeed]=one.suite.cases;
  assert.deepEqual(early.events.map(e=>e[0]),[2,2,6]);
  assert.deepEqual(late.events.map(e=>e[0]),[2,6,6]);
  assert.deepEqual(early.events.map(e=>e[1]),['open','motion','close']);
  assert.deepEqual(control,original.cases[0]);
  assert.equal(control.source,'recorded');assert.equal(otherSeed.source,'generated');
  assert.equal(early.source,'generated');assert.equal(late.checks[0].at,7);
  const all=R.variants(original,{caseId:'cross',offsets:[-2,-1,0,4,5]});
  assert.deepEqual(all.suite.cases.map(c=>c.events.map(e=>e[0])),[[1,4,5],[2,5,6],[6,9,10]]);
  assert.deepEqual(all.skipped.map(s=>s.reason),['range','range']);
  early.events[0][2].actor=9;
  early.events[1][2][0]=12;
  early.checks[0].value=2;
  assert.deepEqual(control,original.cases[0]);assert.deepEqual(original,sample());
  assert.throws(()=>R.extend(original,one),/changed/);
});

test('Every three-action timeline in four steps agrees with a direct shift, including tied events',()=>{
  const s=sample(),c=s.cases[0];
  c.steps=4;c.checks[0].at=4;
  const offsets=[-3,-2,-1,0,1,2,3];
  for(let a=1;a<=4;a++)for(let b=a;b<=4;b++)for(let d=b;d<=4;d++){
    const times=[a,b,d];
    c.events.forEach((e,i)=>{e[0]=times[i]});
    for(const event of ['all',1,2,3]){
      const batch=R.variants(s,{caseId:c.id,event,offsets});
      const allowed=[],skipped=[];
      for(const offset of offsets){
        const shifted=times.map((t,i)=>event==='all'||event===i+1?t+offset:t);
        if(shifted.some(t=>t<1||t>4))skipped.push({seed:c.seed,offset,reason:'range'});
        else if(shifted.some((t,i)=>i&&t<shifted[i-1]))skipped.push({seed:c.seed,offset,reason:'order'});
        else allowed.push(shifted);
      }
      assert.deepEqual(batch.skipped,skipped);
      assert.deepEqual(batch.suite.cases.map(x=>x.events.map(e=>e[0])),allowed);
    }
  }
});

test('Generated inputs cannot transfer reserved seeds or held-out traces into tuning',()=>{
  const s=sample();
  const special={...structuredClone(s.cases[0]),id:'reserved',seed:23,role:'verify'};
  const other={...structuredClone(s.cases[0]),id:'shared',role:'verify'};
  other.events[0][2]={dx:-0.5,actor:1};
  assert.ok(R.sameRoute(s.cases[0],other));
  assert.equal(R.equivalent(s.cases[0],other),false);
  assert.ok(R.equivalent(s.cases[0],{...other,role:'tune',source:'generated'}));
  assert.equal(R.equivalent(s.cases[0],{...other,role:'tune',steps:11}),false);
  assert.equal(R.sameRoute(s.cases[0],special),false);
  other.events[1][0]=6;
  assert.equal(R.sameRoute(s.cases[0],other),false);
  s.cases.push(special,other);
  const b=R.variants(s,{caseId:'cross',event:2,offsets:[0,1],seeds:[13,23]});
  assert.deepEqual(b.points,[{id:'cross',offset:0,seed:13}]);
  assert.deepEqual(b.skipped.map(x=>x.reason),['holdout','holdout','holdout']);
  const v=R.variants(s,{caseId:'shared',event:2,offsets:[-1,-2,0]});
  assert.deepEqual(v.skipped,[{seed:13,offset:-1,reason:'holdout'}]);
  assert.ok(v.suite.cases.every(c=>c.role==='verify'));
  assert.throws(()=>R.plan(v.suite,{search:true}),/tuning case/);
  const merged=R.extend(s,v);
  assert.equal(merged.cases.length,4);assert.equal(merged.cases.at(-1).role,'verify');
  v.suite.cases[0].role='tune';
  assert.throws(()=>R.extend(s,v),/changed/);
});

test('Extension preserves accepted settings, reuses existing traces and avoids duplicate weights',()=>{
  const g=game('jump'),s=structuredClone(g.suite);
  const request={caseId:'late',offsets:[0,1,2]};
  const first=R.variants(s,request);
  s.trial.grace=6;
  const extended=R.extend(s,first);
  assert.deepEqual(extended.trial,s.trial);
  // Offset +1 in "late" is already scripted as "latest".
  assert.equal(extended.cases.length,s.cases.length+1);
  assert.equal(extended.cases[1].id,'latest');
  assert.equal(extended.cases.at(-1).events[0][0],49);
  assert.deepEqual(R.extend(extended,R.variants(extended,request)),extended);
  extended.cases[0].events[0][0]=3;
  assert.equal(s.cases[0].events[0][0],47);
  s.cases[0].seed=31;
  assert.throws(()=>R.extend(s,first),/changed/);
  const bound=sample();
  bound.cases[0].steps=1000;
  const large=R.variants(bound,{caseId:'cross',seeds:Array.from({length:24},(_,i)=>i+200)});
  assert.throws(()=>R.extend(bound,large),/24,000/);
});

test('No windows across unmeasured gaps, miss vs regression, frozen runs and explicit issue output',()=>{
  const g=game('jump'),b=R.variants(g.suite,{caseId:'late',offsets:[-4,-3,-1,0,1,2,3,4]});
  const report=R.run(g,b.suite),d=R.coverage(b,report);
  assert.deepEqual(d.windows.map(w=>[w.from,w.to,w.passed]),[[-4,-3,true],[-1,3,true],[4,4,false]]);
  assert.equal(d.firstMiss.at,96);assert.equal(d.firstLoss,null);
  assert.equal(d.summary.passed,7);
  const frozen=R.simulate(g,R.plan(b.suite));
  const faulty={...g,observe:s=>({...g.observe(s),landings:0})};
  const changed=R.run(faulty,b.suite,{},frozen);
  const loss=R.coverage(b,changed);
  assert.equal(loss.summary.lost,2);
  assert.equal(loss.firstLoss.before,1);assert.equal(loss.firstLoss.after,0);
  assert.match(R.markdown({...changed,coverage:loss}),/First regression.*-4/);
  const variant=structuredClone(b.suite);
  variant.cases[0].events[0][0]--;
  assert.throws(()=>R.run(g,variant,{},frozen),/differs in cases/);
  for(const corrupt of [r=>r.rows.pop(),r=>r.cases.reverse(),r=>r.game='wrong',
    r=>r.rows[0].id='different',r=>r.rows[0].now=!r.rows[0].now]){
    const bad=structuredClone(report);corrupt(bad);
    assert.throws(()=>R.coverage(b,bad));
  }
});

test('One-based selection and valid bounded axes are mandatory before expansion',()=>{
  const s=sample();
  for(const request of [{}, {caseId:'missing'}, {caseId:'cross',extra:1},
    ...[{event:0},{event:4},{event:'1'},{offsets:['1']},{offsets:[0,0]},{offsets:null},
      {offsets:[1.1]},{offsets:[12000]},{offsets:[-10,12]},{offsets:new Array(2)},
      {seeds:[1,1]},{seeds:[]},{seeds:[NaN]},{seeds:[-1]},{seeds:[2147483648]},
      {seeds:[1,2,3],offsets:Array.from({length:22},(_,i)=>i)}].map(x=>({caseId:'cross',...x}))]){
    assert.throws(()=>R.variants(s,request));
  }
  const empty=sample();empty.cases[0].events=[];
  assert.equal(R.variants(empty,{caseId:'cross',seeds:[0,2147483647]}).points.length,2);
  assert.throws(()=>R.variants(empty,{caseId:'cross',offsets:[-1,0]}),/event/);
  const huge=sample();huge.cases[0].steps=12000;
  assert.throws(()=>R.variants(huge,{caseId:'cross',offsets:around}),/24,000/);
  const many=sample();
  many.cases[0].checks=Array.from({length:128},(_,i)=>({...many.cases[0].checks[0],id:'r'+i}));
  assert.throws(()=>R.variants(many,{caseId:'cross',seeds:[0,1,2,3,4,5,6,7,8]}),/1,024/);
  const wide=sample(),payload=Array(16).fill('田'.repeat(100));
  wide.cases[0].events=Array.from({length:256},()=>[2,'say',payload]);
  assert.throws(()=>R.variants(wide,{caseId:'cross',seeds:Array.from({length:32},(_,i)=>i)}),/32 MiB/);
});

test('Deterministic IDs stay unique at 64 characters and in a browser-only JS context',()=>{
  const s=sample();
  const longId='x'.repeat(64);
  s.cases[0].id=longId;
  const request={caseId:longId,offsets:[0,1],seeds:[13,2147483647]};
  const collision=R.variants(s,request).points[1].id;
  s.cases.push({...structuredClone(s.cases[0]),id:collision,seed:42});
  const a=R.variants(s,request);
  assert.equal(new Set(a.points.map(p=>p.id)).size,4);
  assert.ok(a.points.every(p=>p.id!==collision&&p.id.length<=64));
  const ctx=vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root,'scripts','replay.js'),'utf8'),ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.Playtest.variants(s,request))),a);
  assert.deepEqual(R.variants(s,request),a);
});

test('Repeated observations, a reserved JS property name and false frozen data',()=>{
  const s=sample();s.base={toString:1};s.trial={toString:2};
  const g={id:s.game,reset:()=>({}),step(){},observe:()=>({rewards:1})};
  assert.equal(R.run(g,s,{search:true}).search.best.params.toString,2);
  assert.throws(()=>R.run(g,s,{},false),/frozen/);
  const b=R.variants(s,{caseId:'cross',seeds:[17,18]});
  let n=0;
  assert.throws(()=>R.run({...g,observe:()=>({rewards:++n})},b.suite),/Non-repeatable/);
});

function workspace(check){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lappatch-coverage-'));
  try{
    const cli=(args,code=0,cwd=dir,file=script)=>{
      const r=spawnSync(process.execPath,[file,...args],{cwd,encoding:'utf8',windowsHide:true});
      assert.equal(r.status,code,r.error?.message||r.stderr+' · '+args.join(' '));
      return r;
    };
    check(dir,cli);
  }finally{
    assert.equal(path.dirname(dir),path.resolve(os.tmpdir()));
    assert.match(path.basename(dir),/^lappatch-coverage-[a-zA-Z0-9]+$/);
    assert.equal(fs.lstatSync(dir).isSymbolicLink(),false);
    fs.rmSync(dir,{recursive:true});
  }
}
test('Each kind of init exports a self-contained review kit and valid documentation links',()=>{
  workspace((dir,cli)=>{
    for(const id of ['orbit','javascript','python']){
      const web=id==='orbit';
      cli(['init',id,web?'--game':'--engine',id]);
      const cwd=path.join(dir,id);
      const items=fs.readdirSync(cwd);
      for(const name of ['replay.js','report.js','COVERAGE.md','REPORT.md','PROTOCOL.md','PLAYTEST.md']){
        assert.ok(items.includes(name),id+' is missing '+name);
      }
      const content=name=>fs.readFileSync(path.join(cwd,name),'utf8');
      for(const doc of items.filter(n=>n.endsWith('.md'))){
        for(const [,url] of content(doc).matchAll(/\]\(([^)]+)\)/g)){
          if(!url.startsWith('https://'))assert.ok(items.includes(url),id+' '+doc+' → '+url);
        }
      }
      assert.equal(items.includes('notebook.js'),web);
      assert.equal(items.includes('bench.js'),web);
      const help=cli(['--help'],0,cwd,'playtest.cjs').stdout;
      assert.doesNotMatch(help,/node playtest\.cjs (demo|init) /);
      assert.match(cli(['demo','jump'],2,cwd,'playtest.cjs').stderr,/full xqc-playtest skill/);
      if(id==='javascript')assert.match(content('PLAYTEST.md'),/--save runs\.json/);
      if(!web)continue;
      for(const [,url] of content('index.html').matchAll(/(?:src|href)="([^"]+)"/g)){
        if(!url.startsWith('data:'))assert.ok(items.includes(url),'HTML → '+url);
      }
      const args=['run','suite.json','./game.js','--check-defaults','--save','before.json'];
      cli(args,0,cwd,'playtest.cjs');
      cli(['run','suite.json','./game.js','--before','before.json','--use-defaults','--strict','--save','after.json'],0,cwd,'playtest.cjs');
      const exportLine=content('PLAYTEST.md').split('\n').find(s=>s.startsWith('node report.js '));
      cli(exportLine.split(' ').slice(2),0,cwd,'report.js');
      assert.match(content('report.html'),/<!doctype html>/i);
    }
  });
});

test('A default-only regression is visible in a generated project with no manual overrides',()=>{
  workspace((dir,cli)=>{
    for(const id of ['jump','duel','orbit','prism']){
      cli(['init',id,'--game',id]);
      const cwd=path.join(dir,id);
      const run=(args,code=0)=>cli(['run','suite.json','./game.js',...args],code,cwd,'playtest.cjs');
      run(['--save','before.json','--check-defaults']);
      const trial=game(id).suite.trial;
      fs.appendFileSync(path.join(cwd,'game.js'),'\nmodule.exports.suite.trial='+JSON.stringify(trial)+';\n');
      const data=JSON.parse(run(['--before','before.json','--use-defaults','--strict','--json'],1).stdout);
      assert.deepEqual(data.params,trial);
      assert.ok(data.defaultsMatch&&data.summary.lost>0);
      run(['--check-defaults'],2);
      run(['--use-defaults','--set','unused=1'],2);
    }
  });
});
test('CLI sweeps, merged regression suites, portable plans, frozen scores and safe output files',()=>{
  workspace((dir,cli)=>{
    const put=(f,obj)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(obj),{flag:'wx'});
    const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
    const g=game('orbit'),adapter=path.join(root,'assets','games','orbit.js');
    put('source.json',g.suite);
    const select=['--case','burst','--event','2','--radius','2'];
    const trial=['--set','cooldown=8','--set','drain=20'];
    const command=['run','source.json',adapter,...select,...trial];
    assert.match(cli(['--help']).stdout,/report.js/);
    const direct=JSON.parse(cli([...command,'--save','runs.json','--json','--strict']).stdout);
    assert.equal(direct.coverage.summary.passed,1);
    assert.equal(direct.coverage.summary.count,5);
    assert.match(cli([...command,'--require-all'],1).stdout,/1\/5 variants passed/);
    assert.match(cli([...command,'--before','runs.json','--markdown']).stdout,/Seed 21 .*miss -2/);
    const a=JSON.parse(cli(['variants','source.json',...select]).stdout);
    assert.deepEqual(a,R.variants(g.suite,burst).suite);
    cli(['variants','source.json',...select,'--extend','--out','expanded.json']);
    assert.equal(read('expanded.json').cases.length,7);
    const full=JSON.parse(cli(['run','expanded.json',adapter,'--search','--json']).stdout);
    assert.equal(full.search.best.summary.after,12);
    cli(['plan','source.json',...select,...trial,'--out','plan.json']);
    const native=['score','plan.json','runs.json','--source','source.json'];
    const scored=JSON.parse(cli([...native,...select,'--json']).stdout);
    assert.deepEqual(scored,direct);
    cli([...native,...select.slice(0,-1),'1'],2);
    cli([...native],2);cli(['score','plan.json','runs.json',...select],2);
    put('empty.json',null);
    cli([...command,'--before','empty.json'],2);
    cli([...command,'--save','runs.json'],2);
    if(process.platform==='win32')cli([...command,'--out','same.json','--save','SAME.json'],2);
    const mixed=['demo','duel','--case','counter','--seeds','5,6,13','--set','damage=5','--set','cost=2'];
    assert.match(cli([...mixed,'--require-all'],1).stdout,/Skipped seed 13/);
    assert.match(cli(['demo','jump','--case','late','--offsets','-1,0,1']).stdout,/3\/3 variants passed/);
    cli(['demo','jump','--case','ceiling','--event','2','--radius','1','--strict'],1);
    for(const invalid of [['--offsets','1,,3'],['--radius','32'],['--radius','-1'],['--radius','2','--offsets','1'],
      ['--event','0'],['--event','one'],['--seeds','1,2,2'],['--case','late']]){
      cli(['demo','jump','--case','late',...invalid],2);
    }
    cli(['variants','source.json','--radius','2'],2);
    cli(['demo','jump','--event','1'],2);
    cli(['demo','jump','--extend'],2);
  });
});
