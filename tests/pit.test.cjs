'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const P = require('../pit.js');
const L = require('../physics.js');
const garage = {params:P.presets[3],run:L.pack(L.demo)};
test('coast marker matches the next gate exactly and cannot change the live state',()=>{
  const cases=[L.demo,P.early,L.unpack('L80.R65.L100.N18.R201.L16')];
  for(const tune of [...P.presets,{turn:310,coast:640,reverse:31}])for(const keys of cases){
    const path=L.simulate(keys,tune).path;
    for(let f=0;f<=L.total;f++){
      const state=path[f],snapshot=structuredClone(state);
      const guess=P.forecast(state,tune);
      assert.deepEqual(state,snapshot);
      const i=L.gates.findIndex(g=>g.frame>f);
      if(i<0){assert.equal(guess,null);continue}
      const rolled=L.simulate(keys.slice().fill(0,f),tune);
      const x=rolled.path[L.gates[i].frame].x, pass=rolled.hits[i];
      assert.deepEqual(guess,{i,x,pass,dir:pass?0:Math.sign(L.gates[i].x-x)});
    }
  }
});
test('scripted steering with a 200 ms response delay clears the course using the guide',()=>{
  for(const p of P.presets) {
    const delayed=Array(12).fill(-1);
    let state=L.fresh();
    for(let f=0;f<L.total;f++){
      delayed.push(P.forecast(state,p)?.dir??0);
      state=L.tick(state,delayed.shift(),p);
    }
    assert.deepEqual(state.hits,[true,true,true]);
  }
});
test('paste decodes only local replay data or a built-in suite even inside an edited project',()=>{
  const p=P.presets[3];
  const view={frame:116,vs:'175-45-224',night:true,cut:4};
  const hash='#'+P.encode(L.demo,p,view);
  for(const source of [hash,'?lang=en'+hash,P.home+'?lang=zh'+hash]){
    assert.deepEqual(P.paste(source),{kind:'lap',take:{base:L.demo,params:p,...view}});
  }
  const legacy=P.paste(P.home+'#r='+L.pack(P.early));
  assert.equal(legacy.take.cut,12);
  assert.deepEqual(P.paste('?lab=suite&setup=165-65-220'),{kind:'suite',params:p});
  assert.deepEqual(P.paste('?lab=suite').params,{...p,coast:69});
  for(const bad of ['','#p=165-65-220','#r=bad','#r=N480&r=N480','#r=N480&note=hi',
    'https://elsewhere.invalid/lappatch/'+hash,'http://a842869143-source.github.io/lappatch/'+hash,
    '?lab=suite&setup=bad','?lab=suite&lab=suite','?lab=suite'+hash,'javascript:void(1)',
    '?lang=en&to=remote'+hash,'?lab=coast',null,'x'.repeat(8193)])assert.throws(()=>P.paste(bad));
});
test('only the end of a real hold followed by neutral can move',()=>{
  const inputs=L.unpack('N5.L3.N1.L4.N2.R1.N7.R3.L6.N2.R446');
  const base=[...inputs];
  assert.equal(L.pack(P.release(inputs,2)),'N5.L1.N3.L2.N4.R1.N7.R3.L4.N4.R446');
  assert.equal(L.pack(P.release(inputs,18)),'N5.L1.N3.L1.N5.R1.N7.R3.L1.N7.R446');
  assert.deepEqual(inputs,base);
  assert.deepEqual(P.release(inputs,0),inputs);
  for (const cut of [-1,19,0.4,NaN,'0']) assert.throws(()=>P.release(inputs,cut));
  assert.throws(()=>P.release(Array(480),2));
});
test('19 timings find the one-frame B/C split and no phantom differences',()=>{
  const {first,runs}=P.sweep(L.demo,P.presets[2],P.presets[3]);
  assert.equal(runs.length,19);
  assert.deepEqual(first,{cut:12,left:3,right:1,gate:0});
  assert.deepEqual(runs.filter(r=>r.gate>=0),[first]);
  assert.equal(runs[11].right,3);
  assert.equal(runs[13].left,1);
  for (const s of ['N480','L480','N3.L1.N476']) {
    const result=P.sweep(L.unpack(s),P.presets[2],P.presets[3]);
    assert.equal(result.adjustable,0);
    assert.equal(result.first,null);
  }
});
test('share links restore raw input, time, selected tune, scene and reference',()=>{
  const raw=L.unpack('N6.L12.N13.R10.N439');
  const params={turn:133,coast:45,reverse:98};
  const view={cut:6,frame:116,vs:'B',night:true};
  const hash=P.encode(raw,params,view);
  assert.deepEqual(P.decode('#'+hash,garage),{base:raw,params,...view});
  const keys=P.release(raw,6);
  const take=P.snapshot(keys,params,{...view,base:L.pack(raw)});
  assert.deepEqual(P.decode('',{params,run:L.pack(keys),take}),{base:raw,params,...view});
  assert.throws(()=>P.snapshot(L.demo,params,take));
  const userEdit=P.decode('',{params,run:L.pack(L.demo),take});
  assert.equal(userEdit.cut,0);
  assert.deepEqual(userEdit.base,L.demo);
});
test('legacy links preserve effective inputs for both published examples',()=>{
  for (const cut of [0,11,12]) {
    const keys=P.release(L.demo,cut);
    const r=P.decode('#r='+L.pack(keys)+'&p=165-65-220',garage);
    assert.equal(r.cut,cut);
    assert.deepEqual(P.release(r.base,r.cut),keys);
    assert.equal(r.vs,'');
  }
  for (const bad of ['r=','r=R200','cut=-1','cut=19','cut=0.3','vs=%3C','vs=C','p=1-2-3','p=165-65-220-123','f=481','f=-1','night=2']) {
    assert.throws(()=>P.decode('#'+bad,garage),bad);
  }
});
test('explicit zero cut preserves the exact raw take even when it matches a legacy link',()=>{
  const raw=P.release(L.demo,11);
  const modern=P.encode(raw,garage.params,{frame:118});
  const state=P.decode('#'+modern,garage);
  assert.deepEqual(state.base,raw);
  assert.equal(state.cut,0);
  assert.equal(state.frame,118);
  assert.equal(P.decode('#r='+L.pack(raw),{...garage,take:P.snapshot(L.demo,garage.params)}).cut,11);
});

test('all 11,799 cells agree with direct tick scoring and the accepted interval stops at each failing neighbor',()=>{
  const grid=[...P.coastGrid(L.demo,P.presets[3])];
  assert.equal(grid.length,19);
  const [lo,hi]=L.limits.coast;
  for(const [cut,row] of grid.entries()){
    assert.equal(row.length,621);
    const input=P.release(L.demo,cut);
    for(let coast=lo;coast<=hi;coast++){
      const p={...L.stock,coast};
      let state=L.fresh();
      for(let i=0;i<L.gates.at(-1).frame;i++)state=L.tick(state,input[i],p);
      const mask=row[coast-lo];
      assert.equal(P.passes(mask),state.hits.filter(Boolean).length);
      state.hits.forEach((hit,i)=>assert.equal(!!(mask&(1<<i)),hit));
    }
  }
  assert.deepEqual(P.coastRanges(grid,12,65),{ranges:[[69,381]],count:313,nearest:69});
  assert.deepEqual(P.coastRanges(grid,18,65),{ranges:[[209,381]],count:173,nearest:209});
  assert.deepEqual(P.coastRanges(grid,12,83).nearest,83);
  assert.deepEqual(P.coastRanges(grid,12,475).nearest,381);
  assert.equal(P.passes(grid[12][68-lo]),1);
  assert.equal(P.passes(grid[12][69-lo]),3);
  assert.equal(P.passes(grid[13][69-lo]),1);
  assert.equal(P.passes(grid[0][382-lo]),2);
});

test('a disconnected coast range stays disconnected and an empty one gives no recommendation',()=>{
  const a=new Uint8Array(621),b=new Uint8Array(621);
  for(const v of [30,31,33,40])a[v-30]=P.fullMask;
  assert.deepEqual(P.coastRanges([a],0,32),{ranges:[[30,31],[33,33],[40,40]],count:4,nearest:31});
  assert.equal(P.formatRanges([[30,31],[33,33],[40,40]]),'30–31, 33, 40');
  assert.deepEqual(P.coastRanges([a,b],1,32),{ranges:[],count:0,nearest:null});
  assert.throws(()=>P.coastRanges([a],1,32));
  const [idle]=P.coastGrid(Array(L.total).fill(0),L.stock);
  assert.equal(idle.some(Boolean),false);
});

test('randomized timing scan agrees with tick and never introduces new steering',()=>{
  for(let s=1;s<=15;s++) {
    const keys=Array.from({length:L.total},(_,i)=>Math.floor((i+3*s)/(s+8))%3-1);
    const param={turn:35+s,coast:20*s+52,reverse:85+s};
    const report=P.sweep(keys,L.stock,param);
    for (const row of report.runs){
      const v=P.release(keys,row.cut);
      assert(v.every((key,i)=>key===0||key===keys[i]));
      const drive=p=>v.reduce((state,key)=>L.tick(state,key,p),L.fresh()).hits;
      const left=drive(L.stock),right=drive(param);
      assert.equal(row.left,left.filter(Boolean).length);
      assert.equal(row.right,right.filter(Boolean).length);
      assert.equal(row.gate,left.findIndex((ok,i)=>ok!==right[i]));
    }
  }
});
