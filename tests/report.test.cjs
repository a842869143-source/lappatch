'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const report=require('../skills/xqc-playtest/scripts/report.js');
const duel=require('../skills/xqc-playtest/assets/games/duel.js');
const script=require.resolve('../skills/xqc-playtest/scripts/report.js');
const each=(input,transform)=>{const clone=structuredClone(input);transform(clone);return clone};
function readModel(html){
  const contents=html.match(/id="measurements">([\s\S]*?)<\/script>/);
  assert(contents);
  return JSON.parse(contents[1]);
}

test('offline report preserves all measured settings and every check outcome, not just totals',()=>{
  for(const data of [require('../docs/showcase/harvest.json'),R.simulate(duel,R.plan(duel.suite,{search:true}))]){
    const original=structuredClone(data);
    const view=R.review(data.plan,data);
    const model=readModel(report.html(data,{lang:'zh'}));
    assert.deepEqual(original,data);
    assert.equal(model.selected,view.selected);
    assert.equal(model.runs.length,data.runs.length);
    assert.equal(model.baseline,null);
    assert.deepEqual(model.clock,data.plan.suite.clock);
    assert.equal(model.cases.length,data.plan.suite.cases.length);
    for(const [index,row] of model.runs.entries()){
      const evidence=view.at(index);
      assert.deepEqual(row.params,evidence.params);
      assert.deepEqual(row.changes,evidence.cases.map(c=>c.firstChange));
      assert.equal(row.states.length,evidence.summary.count);
      assert.deepEqual(row.frames,data.runs[index].traces.map(t=>t.frames));
      for(const [i,r] of model.rules.entries()){
        const actual=evidence.rows[i], expected=actual.was?(actual.now?'p':'l'):(actual.now?'g':'m');
        assert.equal(row.states[i],expected);
        assert.equal(r.id,actual.id);
        assert.equal(r.at,actual.at);
        assert.equal(model.cases[r.owner].id,actual.case);
        assert.equal(row.frames[r.owner][r.at-1][r.metric],actual.after);
      }
    }
  }
});

test('initial focus is a measured setting, independent of the tuning choice',()=>{
  const data=R.simulate(duel,R.plan(duel.suite,{search:true}));
  const view=R.review(data.plan,data);
  assert.equal(readModel(report.html(data)).index,1);
  for(const index of [0,2,data.runs.length-1]){
    const model=readModel(report.html(data,{index}));
    assert.equal(model.index,index);
    assert.equal(model.selected,view.selected);
    assert.deepEqual(model.runs[index].params,view.at(index).params);
    assert.deepEqual(model.rules.map(r=>r.id),view.at(index).rows.map(r=>r.id));
  }
  for(const index of [-1,0.5,'0',null,data.runs.length])
    assert.throws(()=>report.html(data,{index}),/Unknown measured setting/);
});

test('offline report supports frozen comparisons and omits unrelated run metadata',()=>{
  const s=each(duel.suite,s=>s.trial={...s.base});
  const frozen=R.simulate(duel,R.plan(s,{search:true}));
  const game={...duel,observe:state=>({...duel.observe(state),spentTurn:true})};
  const data=R.simulate(game,R.plan(s));
  const withMetadata=each(data,o=>{o.private='never-copy-this';o.runs[0].traces[0].path='never-copy-this'});
  const doc=report.html(withMetadata,{frozen});
  const model=readModel(doc);
  assert(!doc.includes('never-copy-this'));
  assert.deepEqual(model.baseline,frozen.runs[0].traces.map(t=>t.frames));
  assert.equal(model.runs.length,2);
  assert(model.runs[0].states.includes('l'));
  assert(model.runs[1].states.includes('l'));
  assert(!readModel(report.html(data)).runs[1].states.includes('l'));
  const changed=R.simulate(duel,R.plan(each(s,o=>o.cases[0].seed++)));
  assert.throws(()=>report.html(data,{frozen:changed}),/Frozen/);
});

test('HTML only accepts independently verified runs and known language settings',()=>{
  const data=R.simulate(duel,R.plan(duel.suite));
  const tampered=each(data,o=>o.runs[1].traces[1].repeat[0].hp++);
  assert.throws(()=>report.html(tampered),/Non-repeatable/);
  assert.throws(()=>report.html(data,{frozen:tampered}),/Non-repeatable/);
  assert.throws(()=>report.html(data,{frozen:false}),/raw runs/);
  assert.throws(()=>report.html(R.score(data.plan,data)),/raw runs/);
  assert.throws(()=>report.html(data,{lang:'zh" onload=evil()'}),/--lang/);
  assert.throws(()=>report.html(each(data,o=>o.plan.params[0].cost++)));
  assert.throws(()=>report.html(each(data,o=>o.runs.pop())));
});

test('text and action payloads round trip without escaping their JSON element',()=>{
  const text='</script><img src="elsewhere"><script>alert("&")</script>\u2028\u2029';
  const s={format:'lappatch-suite/1',game:'new',clock:{unit:'tick',hz:35},base:{},trial:{},grid:{},
    cases:[{id:'dock',source:'generated',seed:66,steps:1,events:[[1,'choose',{x:text}]],
      checks:[{id:'one',at:1,metric:'value',op:'eq',value:text}]}]};
  const g={id:'new',reset:()=>({}),step(){},observe:()=>({value:text})};
  const data=R.simulate(g,R.plan(s));
  const html=report.html(data);
  assert(!html.includes('<img'));
  assert.equal((html.match(/<script\b/g)||[]).length,2);
  assert.equal((html.match(/<\/script>/g)||[]).length,2);
  assert(!/<(?:script|link)\b[^>]*\b(?:src|href)=/i.test(html));
  assert.match(html,/default-src 'none'/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/script-src 'nonce-[a-f0-9]+'/);
  const payload=readModel(html);
  assert.equal(payload.rules[0].value,text);
  assert.equal(payload.cases[0].events[0][2].x,text);
  assert.equal(payload.runs[0].frames[0][0].value,text);
});

test('report CLI writes one new file, handles BOM, and refuses stale, malformed or repeated arguments',()=>{
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'lappatch-report-'));
  try{
    function run(args,expected=0){
      const result=spawnSync(process.execPath,[script,...args],{cwd:scratch,encoding:'utf8',windowsHide:true});
      assert.equal(result.status,expected,result.error?.message||result.stderr);
      return result;
    }
    const file=x=>path.join(scratch,x);
    const data=R.simulate(duel,R.plan(duel.suite,{search:true}));
    fs.writeFileSync(file('saved.json'),'\uFEFF'+JSON.stringify(data));
    fs.writeFileSync(file('old.json'),JSON.stringify(R.simulate(duel,R.plan(duel.suite))));
    fs.writeFileSync(file('bad.json'),'{"not-closed-private":');
    fs.writeFileSync(file('null.json'),'null');
    const args=['saved.json','--out','final report.html','--before','old.json','--lang','zh','--index','0'];
    assert.match(run(['--help']).stdout,/--out/);
    assert.match(run(args).stdout,/raw inputs/);
    const text=fs.readFileSync(file('final report.html'),'utf8');
    assert.match(text,/<html lang="zh">/);
    assert(readModel(text).baseline);
    assert.equal(readModel(text).index,0);
    run(args,2);
    assert.equal(text,fs.readFileSync(file('final report.html'),'utf8'));
    for(const params of [[],['saved.json','--out','x.txt'],['saved.json','--out','x.html','--out','y.html'],
      ['saved.json','--out','x.html','--index','2.0'],['saved.json','--out','x.html','--index','999999'],
      ['saved.json','--out','x.html','--unknown'],['saved.json','--out','x.html','--lang','fr'],
      ['saved.json','--out','x.html','--before','null.json'],
      ['saved.json','--out','x.html','--before','bad.json'],['bad.json','--out','x.html']]){
      assert(!run(params,2).stderr.includes('not-closed-private'));
    }
    assert.deepEqual(fs.readdirSync(scratch).sort(),['bad.json','final report.html','null.json','old.json','saved.json']);
  }finally{
    assert.equal(path.dirname(scratch),path.resolve(os.tmpdir()));
    assert.match(path.basename(scratch),/^lappatch-report-[a-zA-Z0-9]+$/);
    assert(!fs.lstatSync(scratch).isSymbolicLink());
    fs.rmSync(scratch,{recursive:true,force:true});
  }
});
