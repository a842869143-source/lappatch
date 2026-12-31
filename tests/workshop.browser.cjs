// Test the actual release file with no network. Chrome input events + a controlled clock.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const unpack=require('./zip-reader.cjs');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const root=path.resolve(__dirname,'..');
const html=pathToFileURL(path.join(root,'dist/Playtest.html')).href;
const problems=[];
async function open(browser,game,touch=false){
  const p=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,
    viewport:touch?{width:390,height:844}:{width:1366,height:820},reducedMotion:'reduce'});
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>problems.push(e.stack||e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push('Offline page used network')});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}));
  await p.clock.install({time:new Date('2026-03-01T00:00:00Z')});
  await p.goto(html+'?lang=en&game='+game);
  await p.waitForSelector('#world');
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
async function file(p,selector){
  const event=p.waitForEvent('download');
  await p.click(selector);
  const data=await event;
  const chunks=[];
  for await(const chunk of await data.createReadStream())chunks.push(chunk);
  return Buffer.concat(chunks);
}
async function supply(p,data){
  await p.locator('#input').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await p.waitForSelector('dialog[open]');
}
const fixture={
  jump:{events:[[40,'jump'],[114,'jump']],rate:30,total:6},
  orbit:{events:[[40,'pulse',0],[48,'pulse',1],[56,'pulse',2],[96,'pulse',1],[108,'pulse',2],[140,'pulse',0],[148,'pulse',2],[156,'pulse',0]],rate:30,total:4},
  duel:{events:['slash','guard','slash','guard','slash','guard'].map((a,i)=>[i+1,a]),total:4},
  prism:{events:[0,1,2,3].map((m,i)=>[i+1,'flip',m]),total:4}
};
async function play(browser,game){
  const f=fixture[game],touch=['prism','duel'].includes(game);
  const p=await open(browser,game,touch);
  const drive=p.locator('#drive');
  if(f.rate){
    assert.equal(await p.innerText('#pace'),'0.5×');
    await p.click('#pace');assert.equal(await p.innerText('#pace'),'1×');
    await p.click('#pace');
  }
  assert.ok(await p.locator('#loss').isVisible());
  await p.click('#loss');
  assert.match(await p.innerText('#caption'),/Lost/);
  await p.click('#old');assert.equal(await p.getAttribute('#old','aria-pressed'),'true');
  await p.click('#next');
  await p.click('#search');await p.click('#preview');
  assert.equal(await p.innerText('.tally b'),f.total+'/'+f.total);
  await p.click('#undo');assert.ok(await p.locator('#loss').isVisible());
  await p.click('#search');await p.click('#preview');
  await p.clock.pauseAt(new Date('2026-03-01T00:00:30Z'));
  await drive.click();
  let time=0;
  for(const [at,verb,key] of f.events){
    if(f.rate){
      const next=Math.floor((at-.5)*1000/f.rate);
      await p.clock.fastForward(next-time);time=next;
      await p.keyboard.press(verb==='jump'?'Space':String(key+1));
    }else{
      const n=verb==='flip'?key:['slash','guard','mend'].indexOf(verb);
      await p.locator('[data-act="'+n+'"]').tap();
    }
  }
  if(f.rate)await p.clock.fastForward(8000);
  assert.equal(await p.innerText('#finish h2'),'Cleared',game);
  await p.click('#inspect');await p.click('#export');
  const suite=JSON.parse((await file(p,'#data')).toString('utf8'));
  assert.equal(suite.cases.at(-1).source,'recorded');
  assert.deepEqual(suite.cases.at(-1).events,f.events);
  const data=JSON.parse((await file(p,'#evidence')).toString('utf8'));
  assert.equal(R.score(data.plan,data).summary.lost,0);
  const zip=await file(p,'#project');assert.equal(zip.readUInt32LE(0),0x04034b50);
  const pack=unpack(zip);
  for(const name of ['playtest.cjs','report.js','game.js','notebook.js','bench.js','index.html','PLAYTEST.md'])assert.ok(pack[name]);
  assert.deepEqual(JSON.parse(pack['suite.json']),suite);
  assert.deepEqual(JSON.parse(pack['baseline.json']),{...suite,base:suite.trial});
  assert.match(pack['PLAYTEST.md'],/--use-defaults --strict/);
  await p.click('#close');await supply(p,suite);await p.click('#apply');
  assert.equal(await p.locator('#pick option').count(),suite.cases.length);
  await supply(p,data);assert.ok(await p.locator('dialog table tbody tr').count()>f.total);
  await p.click('#close');
  data.runs[0].traces[0].repeat[0].bad=1;
  await supply(p,data);assert.match(await p.innerText('#dialogBody'),/Non-repeatable/);
  await p.click('#close');
  await p.click('#handoff');await p.click('#copy');
  assert.ok((await p.evaluate(()=>window.copied)).startsWith('$xqc-playtest'));
  await p.click('#close');await p.click('#language');await p.click('#theme');
  assert.equal(await p.locator('#pick option').count(),suite.cases.length);
  await p.close();console.log(game+' replay, retune, record, ZIP and import OK');
}
async function widths(browser){
  const p=await open(browser,'jump');
  for(const w of [320,375,390,540,768,960,961,1024,1101,1251,1366,1440]){
    await p.setViewportSize({width:w,height:800});
    for(const k of ['jump','duel','prism','orbit']){
      await p.locator('[data-game="'+k+'"]').evaluate(el=>el.click());
      for(let i=0;i<2;i++){
        const bad=await p.evaluate(()=>{
          const errors=[];
          const sels=['.head','.desk','.scene','.bench','.lineHead','.step','.setting','.propose','.timeline'];
          for(const node of [document.documentElement,...document.querySelectorAll(sels.join(','))])
            if(node.scrollWidth-node.clientWidth>2)errors.push(node.className||'document');
          document.getElementById('language').click();
          return errors;
        });
        assert.deepEqual(bad,[],k+' '+w+'px '+bad.join(','));
      }
    }
  }
  await p.close();
}
async function controls(browser){
  const p=await open(browser,'prism',true);
  await p.setViewportSize({width:320,height:720});
  await p.tap('#drive');
  for(const i of [0,1,2,3])await p.tap('[data-act="'+i+'"]');
  assert.match(await p.innerText('#finish'),/overload/i);
  assert.equal(await p.evaluate(()=>{
    const box=document.querySelector('#finish');return box.scrollWidth<=box.clientWidth+2&&box.scrollHeight<=box.clientHeight+2
  }),true);
  await p.tap('#repair');await p.tap('#preview');
  assert.equal(await p.innerText('.tally b'),'6/6');
  await p.tap('[data-drop]');
  const take=JSON.parse((await file(p,'#saveTake')).toString('utf8'));
  assert.equal(take.cases.length,1);
  assert.equal(take.cases[0].source,'recorded');
  await p.tap('#removeTake');
  assert.equal(await p.locator('#pick option').count(),3);
  assert.equal(await p.innerText('.tally b'),'4/4');
  await p.click('#connect');
  assert.match(await p.inputValue('#brief'),/crops/);
  await p.selectOption('#genre','1');
  await p.selectOption('#engine',{index:1});
  await p.fill('#idea','Protect my two lanes');
  const prompt=await p.inputValue('#brief');
  for(const s of ['Godot 4','towers','two lanes','twice','verification'])assert.ok(prompt.includes(s),s);
  await p.fill('#brief','manual changes');
  await p.selectOption('#mode','current');
  assert.match(await p.inputValue('#brief'),/existing Godot/);
  await p.selectOption('#mode','new');
  assert.equal(await p.inputValue('#brief'),'manual changes');
  await p.click('#rewrite');
  assert.equal(await p.inputValue('#brief'),prompt);
  await p.click('details summary');
  assert.match(await p.innerText('#command'),/--engine godot/);
  await p.selectOption('#engine',{index:0});
  assert.match(await p.innerText('#command'),/--engine javascript/);
  await p.selectOption('#genre','9');assert.match(await p.inputValue('#brief'),/last bus/);
  await p.click('#reviewFile');assert.match(await p.inputValue('#brief'),/local HTML/);
  await p.click('#probe');assert.doesNotMatch(await p.inputValue('#brief'),/nearby timings/);
  await p.selectOption('#genre','15');
  assert.ok(!(await p.inputValue('#brief')).includes('crops'));
  await p.selectOption('#mode','demo');
  assert.match(await p.innerText('#command'),/--game prism/);
  assert.equal(await p.locator('#genre').isVisible(),false);
  assert.equal(await p.evaluate(()=>document.querySelector('dialog').scrollWidth-document.querySelector('dialog').clientWidth),0);
  await p.click('#close');await p.click('#connect');
  assert.equal(await p.inputValue('#mode'),'demo');
  await p.selectOption('#mode','new');assert.equal(await p.inputValue('#genre'),'15');
  await p.click('#harvest');await p.waitForSelector('#point');
  assert.match(await p.innerText('#modal'),/37\/45 → 45\/45/);
  assert.ok((await p.getAttribute('dialog a[href*="examples/farm"]','href')).endsWith('/farm/?lang=en'));
  await p.close();
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const k of Object.keys(fixture))await play(browser,k);
    await widths(browser);
    await controls(browser);
    const p=await open(browser,'jump');
    const g=require('../examples/farm/farm.cjs'),s=require('../examples/farm/suite.json');
    const plan=R.plan(s,{set:{price:4},search:true});
    await supply(p,R.simulate(g,plan));
    assert.match(await p.innerText('dialog'),/37\/45 → 45\/45/);
    assert.equal(await p.locator('tbody tr').count(),45);
    await p.selectOption('#point','0');assert.match(await p.innerText('#modal'),/37\/45 → 37\/45/);
    await p.click('#winner');assert.match(await p.innerText('#modal'),/37\/45 → 45\/45/);
    const before=R.simulate(g,R.plan(s));
    await p.locator('#earlier').setInputFiles({name:'frozen.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(before))});
    await p.waitForSelector('#clearBase');
    await p.locator('#earlier').setInputFiles({name:'empty.json',mimeType:'application/json',buffer:Buffer.from('null')});
    await p.waitForSelector('#freezeError:not(:empty)');
    assert(await p.locator('#clearBase').isVisible(),'an invalid baseline must not clear the current one');
    await p.click('.jumpRow >> nth=4');
    const currentStep=Number(await p.innerText('#position'));
    await p.click('#priorStep');assert.equal(await p.innerText('#position'),String(currentStep-1));
    await p.click('#atCheck');assert.equal(await p.innerText('#position'),String(currentStep));
    await p.click('#clearBase');
    await p.click('#close');
    const report=R.run(g,s);
    report.rows[0].metric='<strong id=outside>text</strong>';
    await supply(p,report);assert.equal(await p.locator('#outside').count(),0);
    assert.match(await p.innerText('dialog'),/Summary only/);
    await p.close();
    assert.deepEqual(problems,[]);
    console.log('96 width/genre/language combinations and an independent farming game passed.');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
