#!/usr/bin/env node
// Explicit local adapters are trusted code. JSON plans and replay files are always data.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const R=require('./replay.js');
const assets=path.join(__dirname,'..','assets');
const games=['jump','orbit','duel','prism'];
const engines=['javascript','python','godot','csharp'];
const help=`LapPatch · xqc-playtest
  node playtest.cjs demo [jump|orbit|duel|prism] [options]
  node playtest.cjs init NEW_FOLDER [--game jump|orbit|duel|prism]
  node playtest.cjs init NEW_FOLDER --engine javascript|python|godot|csharp
  node playtest.cjs run SUITE.json TRUSTED_ADAPTER.js [options]
  node playtest.cjs reduce SUITE.json TRUSTED_ADAPTER.js --out REPRO.json
  node playtest.cjs plan SUITE.json [--search] --out PLAN.json
  node playtest.cjs score PLAN.json RUNS.json [--before OLD_RUNS.json] [--strict]
  --set name=value    Override a trial parameter. Repeat for more.
  --lock name         Keep a parameter at baseline, also during search.
  --search            Rank an explicit grid on tuning cases only.
  --save RUNS.json    Save both passes for later --before or local inspection.
  --before RUNS.json  Freeze baseline observations before a code change.
  --out FILE.json     Write new file only. Default output is stdout.
  --json | --markdown   Machine or issue output.
  --check-defaults    JS run only. Compare reset({}, seed) to explicit trial settings.
  --strict            Exit 1 on any new miss. --require-all fails on any miss.
Invalid data, drift or a command error exits 2. Node 20+ with no dependencies.`;

function fail(message){throw Error(message)}
function read(file) {
  const size=fs.statSync(file);
  if(!size.isFile()||size.size>32*1024*1024)fail('Expected a JSON file of at most 32 MiB');
  return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
}
function write(file,value) {
  const text=typeof value==='string'?value:JSON.stringify(value)+'\n';
  if(Buffer.byteLength(text)>32*1024*1024)fail('Output exceeds 32 MiB. Narrow the plan.');
  fs.writeFileSync(file,text,{flag:'wx'});
}
function parse(tokens,allowed) {
  const o={set:{},lock:[],pos:[]};
  for(let n=0;n<tokens.length;n++){
    const arg=tokens[n];
    if(!arg.startsWith('--')) {o.pos.push(arg);continue}
    const name=arg.slice(2);
    if(!allowed.includes(name))fail('Unexpected option '+arg);
    if(!['set','lock'].includes(name)&&Object.hasOwn(o,name))fail('Repeated option '+arg);
    if(['set','lock','before','out','save','game','engine'].includes(name)){
      const value=tokens[++n];
      if(!value||value.startsWith('--'))fail('Missing value after '+arg);
      if(name==='lock')o.lock.push(value);
      else if(name==='set'){
        const match=/^([a-z0-9][a-z0-9._-]*)=(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)$/i.exec(value);
        if(!match||Object.hasOwn(o.set,match[1]))fail('Use one --set name=number per parameter');
        o.set[match[1]]=Number(match[2]);
      }else o[name]=value;
    }else o[name]=true;
  }
  if(o.json&&o.markdown)fail('Choose one output format');
  if(o.out&&o.save&&path.resolve(o.out)===path.resolve(o.save))fail('Use separate --out and --save paths');
  for(const f of [o.out,o.save])if(f&&fs.existsSync(f))fail('Output already exists. Choose a new file.');
  return o;
}
function included(name) {
  if(!games.includes(name))fail('Unknown game. Try '+games.join(', '));
  return require(path.join(assets,'games',name+'.js'));
}
function init(o){
  if(o.pos.length!==1||o.game&&o.engine)fail('Use init NEW_FOLDER with --game or --engine');
  const folder=path.resolve(o.pos[0]), files=new Map();
  if(fs.existsSync(folder))fail('Use a new directory. Existing files are never overwritten.');
  const add=(name,source)=>files.set(name,fs.readFileSync(source,'utf8'));
  if(!fs.existsSync(path.join(assets,'games','jump.js')))fail('Run init from the full xqc-playtest skill');
  add('package.json',path.join(__dirname,'..','package.json'));
  add('playtest.cjs',__filename);
  add('replay.js',path.join(__dirname,'replay.js'));
  add('LICENSE',path.join(__dirname,'..','LICENSE'));
  const instructions=['# LapPatch · '+(o.engine||o.game||'jump'),''];
  if(o.engine==='javascript'){
    add('panel.js',path.join(__dirname,'panel.js'));
    add('PANEL.md',path.join(__dirname,'..','references','panel.md'));
    instructions.push('Follow PANEL.md to connect the test panel to your own game. PROTOCOL.md describes the adapter and suite.',
      '按 PANEL.md 将测试面板接入你的游戏。PROTOCOL.md 说明适配器和测试集的格式。');
  }else if(o.engine){
    if(!engines.includes(o.engine))fail('Choose '+engines.join(', '));
    const entries={python:['runner.py','game.py'],godot:['runner.gd','game.gd','project.godot'],csharp:['LapPatchRunner.cs','DashGame.cs']};
    for(const name of ['suite.json',...entries[o.engine]])add(name,path.join(assets,'native',name));
    add('ENGINES.md',path.join(__dirname,'..','references','engines.md'));
    instructions.push('See ENGINES.md for the '+o.engine+' invocation. Replace the Dash example with real game logic.','',
      '~~~sh','node playtest.cjs plan suite.json --search --out plan.json','# Produce runs.json with the local runner',
      'node playtest.cjs score plan.json runs.json --strict','~~~');
  }else{
    const game=included(o.game??'jump');
    for(const name of ['room.css','room.js','paint.js'])add(name,path.join(assets,name));
    add('index.html',path.join(assets,'starter.html'));
    add('game.js',path.join(assets,'games',game.id+'.js'));
    // Demonstrations intentionally break a check. A new project should start
    // with its shipped defaults protected by every original test.
    const best=R.run(game,game.suite,{search:true}).search.best;
    if(!best||best.summary.count!==best.summary.after)fail('Starter has no fully verified setting');
    const ready={...game.suite,base:{...best.params},trial:{...best.params}};
    const startup=JSON.stringify(best.params);
    files.set('game.js',files.get('game.js')+'\n// Project defaults. Edit trial here. Keep base and suite.json for comparison.\n'+
      ';Object.assign((typeof module==="object"?module.exports:globalThis.ArcadeGames.'+game.id+').suite,'+
      '{base:'+startup+',trial:'+startup+'});\n');
    files.set('suite.json',JSON.stringify(ready,null,2)+'\n');
    instructions.push('Open index.html to play. The page uses game.js and its built-in suite. Export a suite from the page to reuse new inputs on the command line. The independent suite.json freezes the original tests.','',
      '打开 index.html 直接玩。网页使用 game.js 内置场景。通过导出测试集把你自己的操作带到命令行。suite.json 单独保留一份原始测试。','',
      '~~~sh','node playtest.cjs run suite.json ./game.js --save before.json --check-defaults --require-all',
      '# Edit game.js, then replay the original inputs against the frozen observations',
      'node playtest.cjs run suite.json ./game.js --before before.json --strict','~~~');
  }
  add('PROTOCOL.md',path.join(__dirname,'..','references','protocol.md'));
  for(const doc of ['PANEL.md','ENGINES.md','PROTOCOL.md']){
    if(files.has(doc))files.set(doc,files.get(doc).replace(/\]\((panel|engines|protocol)\.md\)/g,(_,name)=>{
      const local=name.toUpperCase()+'.md';
      return ']('+(files.has(local)?local:'https://github.com/a842869143-source/lappatch/blob/main/skills/xqc-playtest/references/'+name+'.md')+')';
    }));
  }
  files.set('PLAYTEST.md',instructions.join('\n')+'\n');
  fs.mkdirSync(folder);
  for(const [name,text] of files)write(path.join(folder,name),text);
  console.log('Created '+folder+' · '+(o.engine==='javascript'?'see PANEL.md':o.engine?'see ENGINES.md':'open index.html')+' · PLAYTEST.md');
}
function human(report) {
  const r=report, s=r.summary;
  const lines=[r.game+' · '+s.before+'/'+s.count+' → '+s.after+'/'+s.count+' · '+s.gained+' gained, '+s.lost+' lost · baseline '+r.baseline];
  lines.push('Base '+JSON.stringify(r.base)+' · Trial '+JSON.stringify(r.params));
  for(const row of r.rows){
    const tag=row.was?(row.now?'pass':'LOST'):(row.now?'gain':'miss');
    lines.push(tag.padEnd(5)+row.case+'/'+row.id+' · '+r.clock.unit+' '+row.at+' · '+row.metric+' '+row.before+' → '+row.after+
      (row.role==='verify'?' [verification]':''));
  }
  if(r.defaultsMatch)lines.push('Defaults reproduce trial observations.');
  if(r.search) {
    const {tested,eligible,best}=r.search;
    lines.push('Search '+eligible+'/'+tested+' settings preserve tuning passes.');
    if(best) {
      lines.push('Selected on tuning cases '+JSON.stringify(best.params)+' · '+best.tune.after+'/'+best.tune.count);
      if(best.verify.count)lines.push('Verification '+best.verify.after+'/'+best.verify.count+' · '+best.verify.lost+' lost');
      if(best.summary.lost)lines.push('Rejected. A preserved check regressed on verification.');
    }else lines.push('No eligible setting in this grid.');
  }
  return lines.join('\n');
}
function main([cmd,...tokens]) {
  if(!cmd||cmd==='--help'||cmd==='help'){console.log(help);return 0}
  if(cmd==='init'){init(parse(tokens,['engine','game']));return 0}
  const flags=['strict','require-all','json','markdown','out','before'];
  const choose=['set','lock','search'];
  const allowed={run:[...choose,...flags,'save','check-defaults'],demo:[...choose,...flags,'save'],score:flags,
    plan:[...choose,'out'],reduce:['set','lock','out']};
  if(!Object.hasOwn(allowed,cmd))fail('Unknown command. Try --help');
  const o=parse(tokens,allowed[cmd]), [first,second]=o.pos;
  const opts={set:o.set,lock:o.lock,search:!!o.search};
  if(cmd==='demo'?o.pos.length>1:o.pos.length!==(cmd==='plan'?1:2))fail('Wrong arguments. Try --help');
  if(cmd==='plan'){
    const p=R.plan(read(first),opts);
    if(o.out)write(o.out,p);else console.log(JSON.stringify(p));
    return 0;
  }
  let p,data,game;
  if(cmd==='score'){
    p=read(first);data=read(second);
  }else{
    if(cmd==='reduce'&&!o.out)fail('Use --out for a reduced suite');
    game=cmd==='demo'?included(first??'jump'):require(path.resolve(second));
    const suite=cmd==='demo'?game.suite:read(first);
    if(cmd==='reduce'){
      const reduced=R.reduce(game,suite,opts);
      write(o.out,reduced.suite);
      console.log(reduced.loss.case+'/'+reduced.loss.id+' · '+reduced.original+' → '+reduced.remaining+' actions');
      return 0;
    }
    p=R.plan(suite,opts);
    data=R.simulate(game,p);
  }
  const report=R.score(p,data,o.before?read(o.before):undefined);
  if(o['check-defaults'])report.defaultsMatch=R.checkDefaults(game,data);
  if(o.save)write(o.save,data);
  if(o.out)write(o.out,report);
  console.log(o.json?JSON.stringify(report):o.markdown?R.markdown(report):human(report));
  const s=report.summary;
  return (o.strict&&s.lost>0)||(o['require-all']&&s.after!==s.count)?1:0;
}
try{process.exitCode=main(process.argv.slice(2))}
catch(err){console.error('Playtest: '+err.message);process.exitCode=2}
