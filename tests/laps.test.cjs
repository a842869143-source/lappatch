const test=require('node:test');
const assert=require('node:assert/strict');
const L=require('../physics');
test('same input, different patches, honest counterexample',()=>{
  let early=L.demo.map((x,i)=>x===L.demo[i+12]?x:0);
  const cases=[L.demo,early];
  const params=[475,100,83,65].map(coast=>({...L.stock,coast}));
  for(const [i,keys] of cases.entries()){
    const all=params.map(p=>L.simulate(keys,p));
    assert.deepEqual(all.map(r=>r.score),[[1,3,3,3],[3,3,3,1]][i]);
    assert.deepEqual(all.map(r=>r.glide),[[23.5,10.4,8.8,6.9],[22,9.7,8.2,6.4]][i]);
    for (let j=0;j<params.length;j++){
      const replay=L.simulate(L.unpack(L.pack(keys)),params[j]);
      assert.deepEqual(replay.path,all[j].path);
      assert.equal(replay.path.length,481);
      assert.equal(replay.path[115].hits.length,0);
      assert.equal(replay.path[116].hits.length,1);
    }
  }
});
test('500 traces roundtrip, stay within road, preserve hit order',()=>{
  let seed=17;
  for(let i=0;i<500;i++){
    const keys=Array.from({length:480},()=>((seed=(Math.imul(1103515245,seed)+12345)>>>0)%3)-1);
    assert.deepEqual(L.unpack(L.pack(keys)),keys);
    let s=L.simulate(keys,{turn:30+i%321,coast:30+i,reverse:30+i%371});
    assert.ok(s.path.every(({x,v,frame,hits})=>Math.abs(x)<=.96&&Math.abs(v)<=1.26&&hits.length===L.gates.filter(g=>frame>=g.frame).length));
  }
});
test('invalid recordings fail closed, zero input is not a good score',()=>{
  for(let bad of ['','X480','L481','N049','N480.','N'+('3'.repeat(90000)),'N239.R240','L480.N1','<h1>'])assert.throws(()=>L.unpack(bad));
  for(let p of [null,{}, {...L.stock,coast:NaN},{...L.stock,turn:12}])assert.throws(()=>L.simulate(L.demo,p));
  assert.throws(()=>L.simulate([0],L.stock));
  let still=L.simulate(L.unpack('N480'),L.stock);
  assert.equal(still.glide,null);assert.equal(still.score,0);
});
