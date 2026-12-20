'use strict';
const L = require('./physics.js');
require('./garage.js');
const assert = require('node:assert/strict');
const recorded=L.unpack(Garage.run);
const early=L.demo.map((x,i)=>L.demo[i+12]===x?x:0);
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
