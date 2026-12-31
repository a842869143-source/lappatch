// Offline regression checks for installed runtimes. Use one or more explicit flags.
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const R=require('./skills/xqc-playtest/scripts/replay.js');
const source=path.join(__dirname,'skills/xqc-playtest/scripts/playtest.cjs');
const flags=process.argv.slice(2);
const engines=new Map();
while(flags.length){
  const flag=flags.shift(),exe=flags.shift();
  if(!['--python','--godot','--csharp'].includes(flag)||!exe||exe.startsWith('--')||engines.has(flag.slice(2))){
    throw Error('Supply --python python, --godot godot and/or --csharp pwsh. Use absolute paths or executable names.');
  }
  engines.set(flag.slice(2),/[\\/]/.test(exe)?path.resolve(exe):exe);
}
if(!engines.size)throw Error('Choose an installed runtime. See CONTRIBUTING.md.');
const parent=fs.realpathSync(os.tmpdir());
const scratch=fs.mkdtempSync(path.join(parent,'lappatch-native-'));
const previous=new Map();
function invoke(cwd,exe,...args){
  return execFileSync(exe,args,{cwd,timeout:30000,windowsHide:true,encoding:'utf8',maxBuffer:33554432});
}
try{
  for(const [name,exe] of engines) {
    const cwd=path.join(scratch,name);
    invoke(scratch,process.execPath,source,'init',name,'--engine',name);
    const cli=(...a)=>invoke(cwd,process.execPath,'playtest.cjs',...a);
    const read=f=>JSON.parse(fs.readFileSync(path.join(cwd,f),'utf8'));
    const sweep=['--case','gap','--event','2','--radius','2'];
    for(const base of ['original','tuned','timing']){
      const plan=base+'.json',runs=base+'-runs.json';
      const opt=base==='tuned'?['--set','cooldown=3','--set','cost=3']:base==='timing'?sweep:['--search'];
      cli('plan','suite.json',...opt,'--out',plan);
      if(name==='python')invoke(cwd,exe,'-B','runner.py',plan,runs);
      if(name==='godot')invoke(cwd,exe,'--headless','--path',cwd,'--log-file',path.join(cwd,'godot.log'),'--script','runner.gd','--',plan,runs);
      if(name==='csharp')invoke(cwd,exe,'-NoProfile','-NonInteractive','-File',path.join(__dirname,'tests','bridge.ps1'),path.join(cwd,plan),path.join(cwd,runs));
      const data=read(runs);
      R.verifyRuns(read(plan),data);
      if(previous.has(base))assert.deepEqual(data,previous.get(base));
      else previous.set(base,data);
      const flags=base==='tuned'?['--before','original-runs.json','--require-all']:
        base==='timing'?['--source','suite.json',...sweep]:[];
      const report=JSON.parse(cli('score',plan,runs,'--json',...flags));
      if(base==='timing'){
        assert.equal(report.coverage.summary.count,5);
        assert.equal(report.coverage.summary.passed,1);
        assert.equal(report.coverage.points.filter(p=>p.passed)[0].offset,0);
        invoke(cwd,process.execPath,'report.js',runs,'--lang','en','--out','timing.html');
        assert.match(fs.readFileSync(path.join(cwd,'timing.html'),'utf8'),/gap-e2-m2-s2/);
      }else if(base==='original'){
        assert.equal(report.firstLoss.at,7);
        assert.equal(report.firstLoss.before,6);
        assert.equal(report.firstLoss.after,2);
        assert.deepEqual(report.search.best.params,{cooldown:3,cost:3});
        assert.equal(report.search.tested,24);
      }else{
        assert.equal(report.summary.after,3);
        assert.equal(report.summary.lost,0);
      }
      const count=data.runs.reduce((n,run)=>n+run.traces.reduce((m,t)=>m+t.frames.length+t.repeat.length,0),0);
      console.log(name,base,count,'observations OK');
    }
  }
  console.log('Dash regression, frozen retest, timing sweep and HTML export passed in '+engines.size+' runtime(s).');
}finally{
  const actual=fs.realpathSync(scratch);
  assert.equal(path.dirname(actual),parent);
  assert.equal(actual,scratch);
  assert.match(path.basename(actual),/^lappatch-native-[A-Za-z0-9]+$/);
  assert.equal(fs.lstatSync(scratch).isSymbolicLink(),false);
  fs.rmSync(scratch,{force:true,recursive:true});
}
