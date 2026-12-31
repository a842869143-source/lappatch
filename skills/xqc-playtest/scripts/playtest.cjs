#!/usr/bin/env node
// Explicit local adapters are trusted code. JSON plans and replay files are always data.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {isDeepStrictEqual}=require('node:util');
const R=require('./replay.js');
const assets=path.join(__dirname,'..','assets');
const games=['jump','orbit','duel','prism'];
const fullKit=fs.existsSync(path.join(assets,'games','jump.js'))&&fs.existsSync(path.join(assets,'starter.html'));
const engines=['javascript','python','godot','csharp'];
const start=fullKit?`
  node playtest.cjs demo [jump|orbit|duel|prism] [options]
  node playtest.cjs init NEW_FOLDER [--game jump|orbit|duel|prism]
  node playtest.cjs init NEW_FOLDER --engine javascript|python|godot|csharp
`:'\n  For demos or new projects use scripts/playtest.cjs in the full xqc-playtest skill.\n';
const help=`LapPatch · xqc-playtest${start}  node playtest.cjs run SUITE.json TRUSTED_ADAPTER.js [options]
  node playtest.cjs variants SUITE.json --case ID [sweep] [--extend] --out VARIANTS.json
  node playtest.cjs reduce SUITE.json TRUSTED_ADAPTER.js --out REPRO.json
  node playtest.cjs plan SUITE.json [--search] --out PLAN.json
  node playtest.cjs score PLAN.json RUNS.json [--before OLD_RUNS.json] [--strict]
  node report.js RUNS.json --out report.html [--before OLD_RUNS.json] [--lang zh|en] [--index N]

Sweep one case in run, variants or plan. For score add --source SUITE.json.
  --case ID           Replay only the selected case and requested variants.
  --event N|all       Shift one action by its one-based index or the whole sequence.
  --radius 4          Include every offset from -4 to +4, in simulation steps.
  --offsets -2,0,3    Explicit integer offsets instead of a radius.
  --seeds 3,9,17      Explicit seeds. Keep the original seed if omitted.
  --extend            In variants, retain all original cases and add unique variants.
Use at most 64 offset × seed combinations. No checks or deadlines move.

  --set name=value    Override a trial parameter. Repeat for more.
  --lock name         Keep a parameter at baseline, also during search.
  --search            Rank an explicit grid on tuning cases only.
  --save RUNS.json    Save both passes for later --before or local inspection.
  --before RUNS.json  Freeze baseline observations before a code change.
  --out FILE.json     Write new file only. Default output is stdout.
  --json | --markdown   Machine or issue output.
  --use-defaults      JS run only. Measure adapter.defaults or adapter.suite.trial and verify reset({}).
  --check-defaults    JS run only. Compare reset({}, seed) to explicit trial settings.
  --strict            Exit 1 on a new miss. --require-all also fails on old misses or skipped variants.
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
    if(['set','lock','before','out','save','game','engine','source','case','event','radius','offsets','seeds'].includes(name)){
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
  const destination=f=>process.platform==='win32'?path.resolve(f).toLowerCase():path.resolve(f);
  if(o.out&&o.save&&destination(o.out)===destination(o.save))fail('Use separate --out and --save paths');
  for(const f of [o.out,o.save])if(f&&fs.existsSync(f))fail('Output already exists. Choose a new file.');
  return o;
}
function included(name) {
  if(!fullKit)fail('Run demo from the full xqc-playtest skill');
  if(!games.includes(name))fail('Unknown game. Try '+games.join(', '));
  return require(path.join(assets,'games',name+'.js'));
}
function init(o){
  if(o.pos.length!==1||o.game&&o.engine)fail('Use init NEW_FOLDER with --game or --engine');
  const folder=path.resolve(o.pos[0]), files=new Map();
  if(fs.existsSync(folder))fail('Use a new directory. Existing files are never overwritten.');
  const add=(name,source)=>files.set(name,fs.readFileSync(source,'utf8'));
  if(!fullKit)fail('Run init from the full xqc-playtest skill');
  add('package.json',path.join(__dirname,'..','package.json'));
  add('playtest.cjs',__filename);
  add('replay.js',path.join(__dirname,'replay.js'));
  add('LICENSE',path.join(__dirname,'..','LICENSE'));
  add('report.js',path.join(__dirname,'report.js'));
  add('COVERAGE.md',path.join(__dirname,'..','references','coverage.md'));
  add('REPORT.md',path.join(__dirname,'..','references','report.md'));
  const instructions=['# LapPatch · '+(o.engine||o.game||'jump'),''];
  if(o.engine==='javascript'){
    add('panel.js',path.join(__dirname,'panel.js'));
    add('PANEL.md',path.join(__dirname,'..','references','panel.md'));
    instructions.push('Follow PANEL.md to connect the test panel to your own game. PROTOCOL.md describes the adapter and suite.',
      '按 PANEL.md 将测试面板接入你的游戏。PROTOCOL.md 说明适配器和测试集的格式。','',
      'When your own adapter (game.js) and suite.json are ready, save runs.json as follows. Alternatively use Runs in the panel and keep the downloaded filename in the report command.',
      '准备好自己的适配器 game.js 和 suite.json 后，执行下面的命令生成 runs.json。也可以在面板选择「实测文件」，再把报告命令里的文件名换成下载的文件名。','',
      '~~~sh','node playtest.cjs run suite.json ./game.js --save runs.json','~~~');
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
    for(const name of ['room.css','room.js','paint.js','notebook.js','bench.js'])add(name,path.join(assets,name));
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
      '# Edit game.js. Test the current startup values against the saved observations.',
      'node playtest.cjs run suite.json ./game.js --before before.json --use-defaults --strict --save after.json','~~~');
  }
  add('PROTOCOL.md',path.join(__dirname,'..','references','protocol.md'));
  instructions.push('','See [COVERAGE.md](COVERAGE.md) for timing and seed tests. 输入时机和种子测试见 COVERAGE.md。','',
    'Export an [interactive report](REPORT.md) from a saved run. 用实测文件生成交互报告。','',
    '~~~sh','node report.js '+(o.engine?'runs.json':'after.json --before before.json')+' --out report.html --lang en','~~~');
  for(const doc of ['PANEL.md','ENGINES.md','PROTOCOL.md','COVERAGE.md','REPORT.md']){
    if(files.has(doc))files.set(doc,files.get(doc).replace(/\]\((panel|engines|protocol|coverage|report)\.md\)/g,(_,name)=>{
      const local=name.toUpperCase()+'.md';
      return ']('+(files.has(local)?local:'https://github.com/a842869143-source/lappatch/blob/main/skills/xqc-playtest/references/'+name+'.md')+')';
    }));
  }
  files.set('PLAYTEST.md',instructions.join('\n')+'\n');
  fs.mkdirSync(folder);
  for(const [name,text] of files)write(path.join(folder,name),text);
  console.log('Created '+folder+' · '+(o.engine==='javascript'?'see PANEL.md':o.engine?'see ENGINES.md':'open index.html')+' · PLAYTEST.md');
}
function numbers(value,name) {
  const tokens=value.split(',');
  if(tokens.length>64||tokens.some(s=>!/^[-+]?\d+$/.test(s)||!Number.isSafeInteger(Number(s))))
    fail('Use a comma-separated list of up to 64 integers for --'+name);
  return tokens.map(Number);
}
function variation(o,suite) {
  if(!o.case)fail('Select the original case with --case ID');
  if(o.offsets&&o.radius)fail('Choose --radius or --offsets');
  const request={caseId:o.case};
  if(o.event&&o.event!=='all'){
    if(!/^\d+$/.test(o.event))fail('Use --event all or a one-based event number');
    request.event=Number(o.event);
  }
  if(o.offsets)request.offsets=numbers(o.offsets,'offsets');
  if(o.seeds)request.seeds=numbers(o.seeds,'seeds');
  if(o.radius){
    if(!/^\d+$/.test(o.radius)||Number(o.radius)>31)fail('Use an integer radius from 0 to 31');
    const r=Number(o.radius);
    request.offsets=Array.from({length:r*2+1},(_,i)=>i-r);
  }
  return R.variants(suite,request);
}
function human(report) {
  const r=report, s=r.summary;
  const lines=[r.game+' · '+s.before+'/'+s.count+' → '+s.after+'/'+s.count+' · '+s.gained+' gained, '+s.lost+' lost · baseline '+r.baseline];
  lines.push('Base '+JSON.stringify(r.base)+' · Trial '+JSON.stringify(r.params));
  if(r.coverage)lines.push(...R.coverageLines(r.coverage));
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
  const sweep=['case','event','offsets','seeds','radius'];
  const allowed={run:[...choose,...flags,...sweep,'save','check-defaults','use-defaults'],demo:[...choose,...flags,...sweep,'save'],
    score:[...flags,...sweep,'source'],plan:[...choose,...sweep,'out'],reduce:['set','lock','out'],variants:[...sweep,'extend','out']};
  if(!Object.hasOwn(allowed,cmd))fail('Unknown command. Try --help');
  const o=parse(tokens,allowed[cmd]), [first,second]=o.pos;
  const opts={set:o.set,lock:o.lock,search:!!o.search};
  if(cmd==='demo'?o.pos.length>1:o.pos.length!==(['plan','variants'].includes(cmd)?1:2))fail('Wrong arguments. Try --help');
  const sweeping=cmd==='variants'||sweep.some(k=>Object.hasOwn(o,k));
  if(sweeping&&!o.case)fail('Select the original case with --case ID');
  if(cmd==='score'&&sweeping!==!!o.source)fail('Provide --source SUITE.json and --case ID together');
  let batch;
  function select(suite){
    if(!sweeping)return suite;
    batch=variation(o,suite);
    return batch.suite;
  }
  if(cmd==='plan'||cmd==='variants'){
    const original=read(first),input=select(original);
    const output=cmd==='plan'?R.plan(input,opts):o.extend?R.extend(original,batch):input;
    if(o.out)write(o.out,output);else console.log(JSON.stringify(output));
    if(batch?.skipped.length)console.error('Skipped variants '+JSON.stringify(batch.skipped));
    return 0;
  }
  let p,data,game;
  if(cmd==='score'){
    p=read(first);data=read(second);
    if(o.source){
      const original=select(read(o.source));
      R.validatePlan(p);
      for(const field of ['game','clock','base','grid','cases']){
        if(!isDeepStrictEqual(original[field],p.suite[field]))fail('Sweep differs from measured plan in '+field);
      }
    }
  }else{
    if(cmd==='reduce'&&!o.out)fail('Use --out for a reduced suite');
    game=cmd==='demo'?included(first??'jump'):require(path.resolve(second));
    let suite=select(cmd==='demo'?game.suite:read(first));
    if(o['use-defaults']){
      if(Object.keys(o.set).length||o.lock.length)fail('Test startup settings without --set or --lock');
      const startup=game.defaults??game.suite?.trial;
      if(!startup)fail('Adapter must expose defaults or suite.trial. Use --set with --check-defaults otherwise.');
      suite=R.validate({...suite,trial:startup});
    }
    if(cmd==='reduce'){
      const reduced=R.reduce(game,suite,opts);
      write(o.out,reduced.suite);
      console.log(reduced.loss.case+'/'+reduced.loss.id+' · '+reduced.original+' → '+reduced.remaining+' actions');
      return 0;
    }
    p=R.plan(suite,opts);
    data=R.simulate(game,p);
  }
  const frozen=o.before?read(o.before):undefined;
  if(o.before&&frozen?.format!=='lappatch-runs/1')fail('Expected matching frozen runs in --before');
  const report=R.score(p,data,frozen);
  if(batch)report.coverage=R.coverage(batch,report);
  if(o['check-defaults']||o['use-defaults'])report.defaultsMatch=R.checkDefaults(game,data);
  if(o.save)write(o.save,data);
  if(o.out)write(o.out,report);
  console.log(o.json?JSON.stringify(report):o.markdown?R.markdown(report):human(report));
  const s=report.summary;
  return (o.strict&&s.lost>0)||(o['require-all']&&(s.after!==s.count||batch?.skipped.length))?1:0;
}
try{process.exitCode=main(process.argv.slice(2))}
catch(err){console.error('Playtest: '+err.message);process.exitCode=2}
