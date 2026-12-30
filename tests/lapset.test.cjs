'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const L = require('../physics.js'), P = require('../pit.js'), S = require('../lapset.js');
const [first,early,late] = S.examples;
const c = P.presets[3], patch = {...c,coast:69}, solved = {...c,turn:170,coast:72};
const none = {ranges:[],count:0,nearest:null};

test('a higher total hides a regression at the last gate of the late hold', () => {
  assert.deepEqual(S.examples.map(item => [item.base,item.cut,item.frame,item.night]), [
    [L.pack(L.demo),0,116,false],[L.pack(L.demo),12,116,false],
    ['N35.L27.N84.R53.N96.L69.N116',0,374,true]
  ]);
  const {rows,...summary} = S.evaluate(S.examples,patch);
  assert.deepEqual(summary,{before:7,after:8,gained:2,lost:1,total:9});
  assert.deepEqual(rows.map(row => [row.gained,row.lost]),[[[],[]],[[0,2],[]],[[],[2]]]);
  for (const [i,keys] of [L.demo,P.early,L.unpack(late.base)].entries()) {
    assert.deepEqual(rows[i].before,L.simulate(keys,c));
    assert.deepEqual(rows[i].after,L.simulate(keys,patch));
  }
  assert.deepEqual([rows[2].before,rows[2].after].map(r => (r.offsets[2]*100).toFixed(2)),['27.95','28.29']);
  assert.equal(S.evaluate(S.examples,solved).after,9);
  assert.equal(S.evaluate(S.examples,solved).lost,0);
});

test('a tied score still reports every changed gate against each saved tune', () => {
  const item = {...first,base:'N20.L7.R14.L42.N52.R13.L11.R70.N60.L15.R4.L26.N146'};
  const other = {...c,coast:250};
  const {rows,...summary} = S.evaluate([{...item,params:other},item],other);
  assert.deepEqual(summary,{before:2,after:2,gained:1,lost:1,total:6});
  assert.deepEqual(rows.map(row => [row.gained,row.lost]),[[[],[]],[[1],[0]]]);
  assert.deepEqual(rows[1].before.hits,[true,false,false]);
  assert.deepEqual(rows[1].after.hits,[false,true,false]);
});

test('the three-way intersection is empty at turn 165 and a single point at 170', () => {
  assert.deepEqual(S.coasts([],c),none);
  assert.deepEqual(S.evaluate([],c),{rows:[],before:0,after:0,gained:0,lost:0,total:0});
  assert.deepEqual(S.coasts([{...first,base:'N480'}],c),none);
  assert.deepEqual(S.coasts([first],c).ranges,[[30,381]]);
  assert.deepEqual(S.coasts([early],c).ranges,[[69,650]]);
  assert.deepEqual(S.coasts([late],c).ranges,[[30,65]]);
  assert.deepEqual(S.coasts([early,first],c),{ranges:[[69,381]],count:313,nearest:69});
  assert.deepEqual(S.coasts(S.examples,c),none);
  assert.deepEqual(S.coasts([late,early,first],Object.freeze({...c,turn:170})),
    {ranges:[[72,72]],count:1,nearest:72});
});

test('the scan matches full simulations for every cell, preserves holes and prefers the lower tie', () => {
  const item = {...first,base:'N50.L9.R20.L29.N24.R12.L24.R65.N31.L9.R22.L76.N109'};
  const params = {turn:226,reverse:349,coast:637};
  const result = S.coasts([item],params);
  assert.deepEqual(result,{ranges:[[95,630],[644,650]],count:543,nearest:630});
  for (const [items,p] of [[[item],params],[S.examples,solved],[S.examples,c]]) {
    const {ranges} = S.coasts(items,p);
    const keys = items.map(entry => P.release(L.unpack(entry.base),entry.cut));
    for (let coast=30; coast<=650; coast++) {
      const ok = keys.every(input => L.simulate(input,{...p,coast}).score === L.gates.length);
      assert.equal(ranges.some(([lo,hi]) => lo<=coast && coast<=hi),ok,'coast '+coast);
    }
  }
});

test('canonical JSON round-trips in Node and in a browser with no storage', () => {
  const raw = {night:false,params:{reverse:220,turn:165,coast:65},frame:480,cut:18,base:'N1.N479'};
  const normalized = S.normalize(raw);
  assert.deepEqual(normalized,{...first,frame:480,base:'N480',cut:18});
  raw.params.turn++;
  assert.equal(normalized.params.turn,165);
  const long = {...first,frame:0,base:L.pack(Array.from({length:L.total},(_,i)=>i%3-1))};
  const full = Array(8).fill(long);
  const ctx = vm.createContext({TextEncoder});
  for (const file of ['physics','pit','lapset']) {
    vm.runInContext(fs.readFileSync(require.resolve('../'+file+'.js'),'utf8'),ctx);
  }
  for (const items of [[],[normalized],S.examples,full]) {
    const text = S.encode(items);
    assert.ok(Buffer.byteLength(text) <= S.maxBytes);
    assert.deepEqual(JSON.parse(text),{format:'lappatch',version:1,laps:items});
    assert.deepEqual(S.decode(text),items);
    assert.equal(ctx.LapSet.encode(ctx.LapSet.decode(text)),text);
  }
  assert.equal(ctx.LapSet.evaluate(ctx.LapSet.examples,patch).lost,1);
});

test('malformed values, sparse rows and extra fields are rejected before simulation', () => {
  for (const key of Object.keys(first)) {
    const missing = {...first};
    delete missing[key];
    assert.throws(() => S.normalize(missing));
  }
  for (const item of [null,{},[],Object.create(first),{...first,note:'private'},
    ...['',null,'R479','R481','N0.N480','L10.N470.'].map(base => ({...first,base})),
    ...[null,-1,19,'1',0.5,NaN].map(cut => ({...first,cut})),
    ...[null,-1,481,'480',0.1,Infinity].map(frame => ({...first,frame})),
    ...[0,1,'true',null].map(night => ({...first,night}))]) {
    assert.throws(() => S.normalize(item));
  }
  for (const params of [null,{},Object.create(c),{...c,secret:'text'},{...c,turn:29},
    {...c,coast:651},{...c,reverse:NaN},{...c,turn:100.5},{...c,reverse:'60'}]) {
    assert.throws(() => S.normalize({...first,params}));
    assert.throws(() => S.evaluate([],params));
    assert.throws(() => S.coasts([],params));
  }
  const withNote = Object.assign([first],{note:'hidden'});
  for (const bad of [null,{},'[]',Array(1),[first,,late],[first,null],withNote,Array(9).fill(first)]) {
    assert.throws(() => S.encode(bad));
    assert.throws(() => S.evaluate(bad,c));
    assert.throws(() => S.coasts(bad,c));
  }
});

test('imports require the exact envelope, supported version and size limit', () => {
  const text = S.encode([first]), doc = JSON.parse(text);
  assert.equal(S.max,8);
  assert.equal(S.maxBytes,32768);
  assert.deepEqual(S.decode(text.padEnd(S.maxBytes)),[first]);
  for (const data of [null,'',text.padEnd(S.maxBytes+1),'[','{}','[]',doc,
    JSON.stringify({...doc,format:'other'}),JSON.stringify({...doc,version:'1'}),
    JSON.stringify({...doc,version:2}),JSON.stringify({...doc,laps:[{...first,note:'hidden'}]}),
    JSON.stringify({...doc,laps:Array(9).fill(first)}),JSON.stringify({...doc,['__proto__']:{}})]) {
    assert.throws(() => S.decode(data));
  }
});
