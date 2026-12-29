'use strict';
const L = require('./physics.js');
require('./garage.js');
const assert = require('node:assert/strict');
const recorded=L.unpack(Garage.run);
const P=require('./pit.js');
const early=P.early;
function report(run,inputs,tune,params){
  const {score,hits,glide,bumps}=L.simulate(inputs,params);
  return {run,tune,coast:params.coast,gates:score,pattern:hits.map(h=>h?'Y':'-').join(''),glidePct:glide,bumps};
}
const presets=[['stock',L.stock],...['A','B','C'].map((name,i)=>[name,{...L.stock,coast:[100,83,65][i]}]),['selected',Garage.params]];
const table = [];
for (const [run,inputs] of [['demo',L.demo],['early',early],['recorded',recorded]]){
  for(const [name,p] of presets)table.push(report(run,inputs,name,p));
}
console.table(table);
assert.deepEqual(table.slice(0,4).map(r=>r.gates),[1,3,3,3]);
assert.deepEqual(table.slice(5,9).map(r=>r.gates),[3,3,3,1]);
console.log('Reference gates reproduced. Your selected tune may still miss a gate.');
const take = P.decode('',Garage);
const rival = take.vs ? P.codes.indexOf(take.vs) : P.rivalOf(Garage.params);
const comparison = P.sweep(take.base,P.presets[rival],Garage.params);
console.log('Release sweep, reference '+P.codes[rival]+' against selected, chosen cut '+take.cut+' frames.');
console.table(comparison.runs.map(({cut,left,right,gate})=>({
  cut,reference:left,selected:right,firstDifferentGate:gate<0?'—':gate+1
})));
assert.deepEqual(P.release(take.base,take.cut),recorded);
if(process.argv.includes('--map')){
  const grid=[...P.coastGrid(take.base,Garage.params)];
  console.log('Coast map. Fixed turn',Garage.params.turn,'and reverse',Garage.params.reverse,'ms.');
  console.log('Values that cleared every gate for every cut from zero to the indicated maximum.');
  console.table(grid.map((row,cut)=>{
    const {ranges,count,nearest}=P.coastRanges(grid,cut,Garage.params.coast);
    return {maxCut:cut,cases:row.length*(cut+1),count,coastMs:P.formatRanges(ranges)||'—',nearest};
  }));
}
if(take.frame){
  console.log('Inspection frame',take.frame);
  for(const [name,param] of [['reference',P.presets[rival]],['selected',Garage.params]]) {
    const run=L.simulate(recorded,param), gate=L.gates.findIndex(g=>g.frame===take.frame);
    console.log(name,'x',run.path[take.frame].x,gate<0?'':'offset '+(100*run.offsets[gate]).toFixed(2)+'%');
  }
}
