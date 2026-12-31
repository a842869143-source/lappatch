'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const P=require('../pit.js'),S=require('../lapset.js'),Lab=require('../lab.js');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('README links reach real assets, supported drills and reproducible frames in both languages',()=>{
  const groups=[];
  for(const name of ['docs/RACING.md','docs/RACING.en.md']){
    const input=read(name);
    const links=[...input.matchAll(/(?:\]\(|(?:href|src|srcset)=")([^)"\s]+)/g)]
      .map(m=>m[1].replaceAll('&amp;','&'));
    const local=links.filter(s=>!s.startsWith('https:'));
    assert.ok(local.length>=10);
    for(const target of local){
      const filename=target.split(/[?#]/)[0];
      assert.ok(fs.statSync(path.join(root,path.dirname(name),filename)).isFile(),filename);
    }
    const pages=links.filter(s=>s.startsWith(P.home)).map(s=>new URL(s));
    const lang=name==='docs/RACING.md'?'zh':'en';
    for(const u of pages){
      assert.equal(u.searchParams.get('lang'),lang);
      if(u.hash){
        const {take}=P.paste(u.href);
        assert.equal(take.frame,116);
      }
      if(u.searchParams.has('drill'))assert.ok(['split','rescue','tune','suite'].includes(u.searchParams.get('drill')));
      if(u.searchParams.has('lab'))assert.ok(['coast','suite'].includes(u.searchParams.get('lab')));
    }
    const tests=pages.filter(u=>u.searchParams.get('lab')==='suite');
    const setups=new Set(tests.map(u=>P.triple(P.paste(u.href).params)));
    assert.deepEqual(setups,new Set(['165-69-220','170-72-220','184-88-220']));
    for(const t of setups){
      const p=P.readTriple(t);
      const r=Lab.report(S.examples,p,lang==='zh');
      assert.equal(r.counts,t==='165-69-220'?'7/9 → 8/9':'7/9 → 9/9');
      if(t==='165-69-220')continue;
      const effects=Lab.effects(S.examples,p);
      assert.ok(input.includes(Lab.percent(effects.maxOffset)));
      assert.ok(input.includes(effects.glidePct.toFixed(1)+'%'));
    }
    groups.push(pages.map(u=>{u.searchParams.delete('lang');return u.href}).sort());
    assert.equal(input.split('<details>').length,input.split('</details>').length);
    assert.match(input,/issues\/new\?template=replay\.yml/);
  }
  assert.deepEqual(groups[0],groups[1]);
  assert.match(read('.github/ISSUE_TEMPLATE/replay.yml'),/id: reproduce/);
});

test('Workshop links cover every starter and the actual independent measurement',()=>{
  const pages=[];
  for(const file of ['README.md','README.en.md']){
    const l=file==='README.md'?'zh':'en';
    const doc=read(file);
    const links=[...doc.matchAll(/(?:\]\(|(?:href|src|srcset)=")([^)"\s]+)/g)].map(m=>m[1].replaceAll('&amp;','&'));
    for(const link of links.filter(x=>!x.startsWith('https:'))){
      const f=path.resolve(root,link.split(/[?#]/)[0]);
      assert(f.startsWith(root+path.sep)&&fs.statSync(f).isFile(),link);
    }
    const urls=links.filter(x=>x.startsWith(P.home)).map(s=>new URL(s));
    for(const u of urls)assert.equal(u.searchParams.get('lang'),l);
    const games=urls.map(u=>u.searchParams.get('game')).filter(Boolean);
    assert.deepEqual([...new Set(games)].sort(),['duel','jump','orbit','prism']);
    assert.ok(urls.find(u=>u.searchParams.get('demo')==='farm'));
    assert.ok(urls.find(u=>u.searchParams.get('connect')==='1'));
    assert.ok(urls.find(u=>u.pathname.endsWith('/drive.html')));
    assert.ok(urls.find(u=>u.pathname.endsWith('/examples/farm/')));
    assert.ok(urls.some(u=>u.searchParams.get('learn')==='1'));
    assert.ok(urls.some(u=>u.searchParams.get('challenge')==='burst'));
    assert.ok(urls.some(u=>u.pathname.endsWith('/examples/beacon/')&&u.searchParams.get('challenge')==='ice'));
    assert.ok(urls.some(u=>u.pathname.endsWith('/examples/noodle/')));
    for(const asset of ['Frost.zip','Beacon.zip','Noodle.zip','Playtest.html','xqc-playtest.zip']){
      assert.ok(links.some(l=>l.endsWith('/releases/latest/download/'+asset)),asset);
    }
    assert.ok(doc.includes(l==='zh'?'## 安装 Skill':'## Install the skill'));
    pages.push(urls.map(u=>{u.searchParams.delete('lang');return u.href}).sort());
  }
  assert.deepEqual(...pages);
  const R=require('../skills/xqc-playtest/scripts/replay.js');
  const actual=JSON.parse(read('docs/showcase/harvest.json'));
  const g=require('../examples/farm/farm.cjs'),s=JSON.parse(read('examples/farm/suite.json'));
  const plan=R.plan(s,{set:{price:4},search:true});
  assert.deepEqual(actual,R.simulate(g,plan));
  const viewer=R.review(plan,actual);
  assert.equal(viewer.at(viewer.selected).summary.after,45);
  assert.equal(viewer.frame(1,0,7).after.bought,3);
  assert.equal(viewer.frame(1,0,7).before.bought,0);
  assert.ok(viewer.frame(1,0,7).actions.some(e=>e[1]==='buy'));
  assert.throws(()=>viewer.at(-1));assert.throws(()=>viewer.frame(0,0,0));
});

test('public sample library imports and demonstrates the documented regression',()=>{
  const fixture=read('CONTRIBUTING.md').split('```json\n')[1].split('\n```')[0];
  const items=S.decode(fixture);
  assert.deepEqual(items,[S.examples[2]]);
  const [row]=S.evaluate(items,P.readTriple('165-69-220')).rows;
  assert.deepEqual(row.lost,[2]);
});
