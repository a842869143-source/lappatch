'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const L=require('./physics.js'),P=require('./pit.js'),S=require('./lapset.js'),Lab=require('./lab.js');
require('./garage.js');

function checkLap(map) {
  const take=P.decode('',Garage);
  const recorded=L.unpack(Garage.run);
  const presets=P.presets.map((p,i)=>[i===0?'stock':P.codes[i],p]);
  const table=[];
  for(const [run,inputs] of [['demo',L.demo],['early',P.early],['recorded',recorded]]) {
    for(const [tune,params] of [...presets,['selected',Garage.params]]) {
      const {score,hits,glide,bumps}=L.simulate(inputs,params);
      table.push({run,tune,coast:params.coast,gates:score,pattern:hits.map(h=>h?'Y':'-').join(''),glidePct:glide,bumps});
    }
  }
  console.table(table);
  assert.deepEqual(table.slice(0,4).map(r=>r.gates),[1,3,3,3]);
  assert.deepEqual(table.slice(5,9).map(r=>r.gates),[3,3,3,1]);
  console.log('Reference gates reproduced. Your selected tune may still miss a gate.');
  const scan=take.vs ? P.refTune(take.vs) : P.presets[P.rivalOf(Garage.params)];
  const comparison=P.sweep(take.base,scan,Garage.params);
  console.log('Release sweep, reference '+P.refCode(scan)+' against selected, chosen cut '+take.cut+' frames.');
  console.table(comparison.runs.map(({cut,left,right,gate})=>({
    cut,reference:left,selected:right,firstDifferentGate:gate<0?'—':gate+1
  })));
  assert.deepEqual(P.release(take.base,take.cut),recorded);
  if(map){
    const grid=[...P.coastGrid(take.base,Garage.params)];
    console.log('Coast map. Fixed turn',Garage.params.turn,'and reverse',Garage.params.reverse,'ms.');
    console.log('Values that cleared every gate for every cut from zero to the indicated maximum.');
    console.table(grid.map((row,cut)=>{
      const {ranges,count,nearest}=P.coastRanges(grid,cut,Garage.params.coast);
      return {maxCut:cut,cases:row.length*(cut+1),count,coastMs:P.formatRanges(ranges)||'—',nearest};
    }));
  }
  if(take.frame){
    const ref=take.vs ? scan : L.stock;
    console.log('Inspection frame',take.frame,'· reference',P.refCode(ref));
    for(const [name,param] of [['reference',ref],['selected',Garage.params]]) {
      const run=L.simulate(recorded,param), gate=L.gates.findIndex(g=>g.frame===take.frame);
      console.log(name,'x',run.path[take.frame].x,gate<0?'':'offset '+Lab.percent(run.offsets[gate]));
    }
  }
}

function parse(args) {
  const flags=new Set();
  let file,params=Garage.params,language='en';
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(!['--map','--suite','--tune','--search','--json','--strict','--markdown'].includes(flag)||flags.has(flag))
      throw Error('Invalid option. Run node check.cjs --help');
    flags.add(flag);
    if(flag==='--tune')params=P.readTriple(args[++i]);
    if(flag==='--markdown'&&['en','zh'].includes(args[i+1]))language=args[++i];
    if(flag==='--suite'&&args[i+1]&&!args[i+1].startsWith('--'))file=args[++i];
  }
  const suite=flags.has('--suite');
  if(suite?flags.has('--map'):[...flags].some(f=>f!=='--map'))
    throw Error('Use --map alone or --suite with optional flags. See --help');
  if(flags.has('--markdown')&&(flags.has('--json')||flags.has('--search')))
    throw Error('Use --markdown separately from --json or --search');
  return {suite,flags,params,file,language};
}

function runSuite({file,params,flags,language}) {
  let items=S.examples;
  if(file){
    const stat=fs.statSync(file);
    if(!stat.isFile()||stat.size>S.maxBytes) throw Error('Choose a lap JSON file of at most 32 KiB');
    try { items=S.decode(fs.readFileSync(file,'utf8')) } catch { throw Error('Invalid LapPatch lap set') }
    if(!items.length)throw Error('Empty lap set');
  }
  if(flags.has('--markdown')){
    const report=Lab.report(items,params,language==='zh');
    process.stdout.write(report.markdown);
    if(flags.has('--strict')&&report.flag==='loss')process.exitCode=1;
    return;
  }
  const {rows,...scores}=S.evaluate(items,params);
  const gates=indices=>indices.map(i=>i+1);
  const laps=rows.map(({before,after,gained,lost},i)=>({
    lap:i+1,baseline:P.triple(items[i].params),cut:items[i].cut,
    before:before.score,after:after.score,gained:gates(gained),lost:gates(lost),
    glide:[before.glide,after.glide],
    gates:L.gates.map(({frame},j)=>({frame,pass:[before.hits[j],after.hits[j]],offset:[before.offsets[j],after.offsets[j]]}))
  }));
  const result={params,scores,laps,coasts:S.coasts(items,params)};
  if(flags.has('--search')){
    const scan=[...Lab.search(items,params)];
    const options=Lab.choices(scan,params);
    const withEffects=option=>option&&({...option,effects:Lab.effects(items,{...params,turn:option.turn,coast:option.coast})});
    result.search={minTurn:scan[0].turn,maxTurn:scan.at(-1).turn,current:Lab.effects(items,params),
      near:withEffects(options.near),wide:withEffects(options.wide)};
  }
  if(flags.has('--json')) console.log(JSON.stringify(result,null,2));
  else {
    console.log(file?'Saved laps':'Three fixtures (includes a synthetic late hold)','· candidate',P.triple(params));
    console.table(laps.map(({lap,baseline,cut,before,after,gained,lost})=>({
      lap,baseline,cut,before,after,gained:gained.join(', ')||'—',lost:lost.join(', ')||'—'
    })));
    for(const lap of laps){
      lap.gates.forEach(({frame,pass,offset},i)=>{
        if(pass[0]!==pass[1])console.log('Lap',lap.lap,'gate',i+1,'frame',frame,pass[1]?'gained':'lost',offset.map(Lab.percent).join(' → '));
      });
    }
    console.log(scores.before+'/'+scores.total,'→',scores.after+'/'+scores.total,'· gained',scores.gained,'· lost',scores.lost);
    console.log('All-pass Coast (ms) at Turn',params.turn,'·',P.formatRanges(result.coasts.ranges)||'none');
    if(result.search){
      const {minTurn,maxTurn,near,wide}=result.search;
      console.log('Search · Turn',minTurn+'–'+maxTurn,'ms · Reverse',params.reverse,'ms');
      const show=effect=>'max offset '+Lab.percent(effect.maxOffset)+' · glide '+
        (effect.glidePct===null?'—':effect.glidePct.toFixed(1)+'%')+' · wall contacts '+effect.bumps;
      console.log('Current · '+show(result.search.current));
      for(const [name,option] of [['Least Turn change',near],['Widest Coast interval',wide]])
        console.log(name,option?option.turn+'-'+option.coast+'-'+params.reverse+' · Coast '+P.formatRanges([[option.lo,option.hi]])+' ms · '+show(option.effects):'none');
    }
  }
  if(flags.has('--strict')&&scores.lost>0)process.exitCode=1;
}
if(require.main===module) {
  try {
    const args=process.argv.slice(2);
    if(args.includes('--help'))console.log(
      'node check.cjs [--map]\nnode check.cjs --suite [laps.json] [--tune TURN-COAST-REVERSE] [--search] [--json] [--strict]\n'+
      'node check.cjs --suite [laps.json] [--tune TURN-COAST-REVERSE] --markdown [en|zh] [--strict]\n'+
      'Without a file, --suite uses the three built-in cases. Without --tune, it reads garage.js.\n'+
      '--strict exits 1 if any previously passed gate is lost. Invalid input exits 2.');
    else {
      const options=parse(args);
      if(options.suite)runSuite(options);
      else checkLap(options.flags.has('--map'));
    }
  } catch(error) {
    console.error(error.message);
    process.exitCode=2;
  }
}
