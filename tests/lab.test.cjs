'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const L=require('../physics.js'),P=require('../pit.js'),Lab=require('../lab.js'),S=require('../lapset.js');
const p={...L.stock,coast:69},q={...L.stock,turn:174,coast:88};
const [demo,early,late]=S.examples;

test('custom comparisons keep both cars in URLs, exported projects and manual edits',()=>{
  const view={frame:374,cut:3,vs:P.refCode(q),night:true};
  const base=L.unpack(late.base);
  const hash=P.encode(base,p,view);
  const garage={run:L.pack(P.release(base,3)),params:p};
  assert.equal(P.refCode(q),'174-88-220');
  assert.deepEqual(P.refTune(view.vs),q);
  assert.deepEqual(P.decode(hash,garage),{params:p,base,...view});
  garage.take=P.snapshot(L.unpack(garage.run),p,{...view,base:late.base});
  assert.deepEqual(P.decode('',garage),{params:p,base,...view});
  assert.equal(P.decode('',{...garage,params:q}).vs,'');
  for(const bad of ['vs=165-69-220','vs=165-29-220','vs=0-1-0','p=165-65-220&vs=165-65-220',
    'p=165-065-220','f=8&f=7','r=N480&r=N480','cut=3&cut=4','night=1&night=1'])
    assert.throws(()=>P.decode(bad,garage),bad);
  assert.equal(Lab.percent(.27999072279953097),'27.9991%');
  assert.equal(Lab.percent(.280022),'28.0022%');
  const idle=Array(L.total).fill(0);
  for(const i of [0,1,L.total-1]){
    const sparse=idle.slice();delete sparse[i];
    assert.throws(()=>L.simulate(sparse,p));
  }
});

function local(initial=null) {
  return {value:initial,
    getItem(k){assert.equal(k,Lab.key);return this.value},
    setItem(k,v){assert.equal(k,Lab.key);this.value=v},
    removeItem(k){assert.equal(k,Lab.key);this.value=null}
  };
}
test('library merges atomically and keeps a frozen copy without duplicating a lap on seek',()=>{
  const storage=local(),a=Lab.library(()=>storage);
  const item={...demo,params:{...p}};
  assert.equal(a.add([item]),'added');
  item.params.turn=199;
  assert.equal(a.items[0].params.turn,p.turn);
  assert.equal(a.add([{...demo,params:p,frame:113}]),'duplicate');
  assert.equal(a.items[0].frame,demo.frame);
  assert.equal(a.add(S.examples),'added');
  const group=a.items;
  assert.equal(group.length,4);
  assert.equal(a.add([1,2,3,4,5].map(cut=>({...demo,cut}))),'full');
  assert.throws(()=>a.add([{...demo,cut:4},{...demo,cut:33}]));
  assert.deepEqual(a.items,group);
  const b=Lab.library(()=>storage);
  assert.deepEqual(b.items,group);
  assert.equal(b.remove(-1),undefined);
  while(b.items.length)b.remove(0);
  assert.equal(storage.value,null);
});

test('storage denial, quota, malformed data and another tab never clobber saved data',()=>{
  const denied=Lab.library(()=>{throw Error('denied')});
  assert.equal(denied.state,'memory');
  assert.equal(denied.add([demo]),'added');
  const full=local(S.encode([demo]));
  full.setItem=()=>{throw Error('quota')};
  const quota=Lab.library(()=>full);
  quota.add([late]);
  assert.equal(quota.state,'memory');
  assert.deepEqual(S.decode(full.value),[demo]);
  const corrupt=local('bad');
  const c=Lab.library(()=>corrupt);
  c.add([early]);
  assert.equal(c.state,'unreadable');
  assert.equal(corrupt.value,'bad');
  const storage=local(),a=Lab.library(()=>storage),b=Lab.library(()=>storage);
  a.add([late]);b.add([demo]);
  assert.equal(b.state,'changed');
  assert.deepEqual(S.decode(storage.value),[late]);
  assert.deepEqual(b.items,[demo]);
});

test('bounded search distinguishes a thin all-pass point from the widest contiguous interval',()=>{
  const rows=[...Lab.search(S.examples,p)];
  assert.equal(rows.length,41);
  assert.deepEqual([rows[0].turn,rows.at(-1).turn],[145,185]);
  const {near,wide}=Lab.choices(rows,p);
  assert.deepEqual(near,{turn:170,coast:72,lo:72,hi:72,width:1});
  assert.deepEqual(wide,{turn:184,coast:88,lo:83,hi:93,width:11});
  for(const {turn,lo,hi} of [near,wide]){
    for(let coast=lo-1;coast<=hi+1;coast++){
      const r=S.evaluate(S.examples,{...p,turn,coast});
      assert.equal(r.after===9,coast>=lo&&coast<=hi);
    }
  }
  const edge=[{...early,base:'N480',cut:0}];
  const maxTurn=L.limits.turn[1];
  const limited=[...Lab.search(edge,{...p,turn:maxTurn})];
  assert.equal(limited.length,21);
  assert.deepEqual(Lab.choices(limited,p),{near:null,wide:null});
  assert.throws(()=>[...Lab.search([],p)]);
});

test('search displays worst gate and average travel per release, preserving missing data',()=>{
  const near={...p,turn:170,coast:72},wide={...p,turn:184,coast:88};
  const stats=Lab.effects(S.examples,near);
  assert.equal(Lab.percent(stats.maxOffset),'27.9991%');
  assert.equal(stats.glidePct,7.4);assert.equal(stats.releases,9);
  const other=Lab.effects(S.examples,wide);
  assert.equal(Lab.percent(other.maxOffset),'27.68%');
  assert.equal(other.glidePct,9);
  const idle={...demo,base:'N480'};
  assert.deepEqual(Lab.effects([idle],p),{maxOffset:.5,glidePct:null,releases:0,bumps:0});
  const wall=Lab.effects([{...idle,base:'R480'}],p);
  assert.equal(wall.bumps,1);
  assert.equal(Lab.effects([idle,late],p).glidePct,Lab.effects([late],p).glidePct);
});

test('public summaries highlight a lost gate first and never serialize private traces',()=>{
  const pub=Lab.report(S.examples,p,true);
  assert.deepEqual([pub.flag,pub.lap,pub.gate],['loss',2,2]);
  assert.equal(pub.line,'7/9 → 8/9 · 救回 2 门 · 丢掉 1 门');
  assert.equal(pub.note,'门心偏差 27.95% → 28.29% · 上限 28%');
  assert.deepEqual(P.readTriple(new URL(pub.url).searchParams.get('setup')),p);
  assert.equal(Lab.report([],p,true),null);
  for(const zh of [true,false]){
    const user=Lab.report([{...early,base:'L33.N447'},late],p,zh);
    assert.equal(user.url,'');
    assert.doesNotMatch(JSON.stringify(user),/L33|N447|L69|N116|https|path|base":/);
    assert.equal(user.rows.length,2);
    assert.equal(user.rows[1].cells[2],'loss');
    assert.equal(Lab.report([demo],demo.params,zh).flag,'pass');
    assert.equal(Lab.report([early],early.params,zh).flag,'miss');
    assert.equal(Lab.report([early],p,zh).flag,'gain');
  }
});

test('CLI emits machine-readable changes and strict failure on regressions, not on unchanged misses',t=>{
  const run=(...args)=>spawnSync(process.execPath,[path.resolve(__dirname,'../check.cjs'),...args],{encoding:'utf8',windowsHide:true});
  const check=(status,...args)=>{
    const r=run(...args);
    if(r.error)throw r.error;
    assert.equal(r.status,status,r.stderr||r.stdout);
    return r.stdout;
  };
  const baseline=JSON.parse(check(0,'--suite','--json','--strict','--tune','165-65-220'));
  assert.equal(baseline.scores.after,7);
  assert.equal(baseline.scores.lost,0);
  const output=JSON.parse(check(1,'--suite','--json','--search','--strict','--tune','165-69-220'));
  assert.deepEqual(output.scores,{before:7,after:8,gained:2,lost:1,total:9});
  assert.equal(output.search.near.coast,72);
  assert.equal(output.search.near.effects.glidePct,7.4);
  assert.equal(output.search.wide.effects.glidePct,9);
  assert.deepEqual(output.laps[2].lost,[3]);
  assert.equal(output.laps[2].gates[2].frame,374);
  assert.equal(output.laps[2].gates[2].offset[1],L.simulate(L.unpack(late.base),p).offsets[2]);
  assert.match(check(0,'--suite','--tune','170-72-220','--strict'),/9\/9/);
  assert.equal(check(1,'--suite','--tune','165-69-220','--markdown','zh','--strict'),Lab.report(S.examples,p,true).markdown);
  assert.equal(check(0,'--suite','--markdown'),Lab.report(S.examples,demo.params,false).markdown);
  check(2,'--suite','--json','--markdown');
  check(2,'--suite','--search','--markdown');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lappatch-tests-'));
  const file=path.join(dir,'laps.json');
  t.after(()=>{fs.unlinkSync(file);fs.rmdirSync(dir)});
  fs.writeFileSync(file,S.encode([late]));
  assert.equal(check(1,'--suite',file,'--markdown','--strict','--tune','165-69-220'),Lab.report([late],p,false).markdown);
  assert.match(check(1,'--suite',file,'--tune','165-69-220','--strict'),/gate 3 frame 374 lost/);
  for(const bad of [S.encode([]),'{}','a'.repeat(32769)]){
    fs.writeFileSync(file,bad);
    check(2,'--suite',file);
  }
  for(const args of [['--strict'],['--suite','--map'],['--suite','--tune','100-100-999'],['--suite','--tune'],['--suite','--oops']])check(2,...args);
});
