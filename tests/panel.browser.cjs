// Test both the independent farm project and a host which has no farm or arcade rules.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const game=require('../examples/farm/game.js');
const farm=require('../build.cjs').frostProject();
const types={js:'text/javascript',html:'text/html',css:'text/css'};
async function download(p,selector){
  const start=p.waitForEvent('download');
  await p.click(selector);
  const file=await start,chunks=[];
  for await(const b of await file.createReadStream())chunks.push(b);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
const action=key=>'[data-action="'+key+'"]';
async function differentGame(p){
  const result=await p.evaluate(()=>{
    const R=Playtest;
    const host=document.createElement('div');document.body.append(host);
    const game={id:'bridge',reset:({speed},seed)=>({x:seed,speed}),
      step(s,events){for(const [,name,v] of events)if(name==='go')s.x+=v.x*s.speed},
      observe:s=>({x:s.x})};
    const suite={format:'lappatch-suite/1',game:game.id,clock:{unit:'tick',hz:25},
      base:{speed:1},trial:{speed:2},grid:{speed:[1,2,3]},cases:[
        {id:'race',seed:2,steps:3,events:[[2,'go',{actor:1,x:2}]],source:'scripted',
          checks:[{id:'arrive',at:3,metric:'x',op:'gte',value:6}]},
        {id:'safe',seed:4,role:'verify',steps:1,events:[[1,'go',{actor:2,x:1}]],source:'generated',
          checks:[{id:'edge',at:1,metric:'x',op:'lte',value:5}]}
      ]};
    const notes=[];
    const panel=R.mount(host,{game,suite,lang:'en',labels:{speed:'<i id=bad>unsafe</i>'}});
    const root=host.firstElementChild.shadowRoot;
    root.querySelector('[data-action=search]').click();
    notes.push(root.querySelector('.box').textContent.includes('Rejected'),!!root.querySelector('#bad'),
      !!root.querySelector('[data-action=use]'),!!root.querySelector('[data-action=apply]'));
    const fixed=panel.runs();
    const c=R.recorder('new-take',2);
    c.push(2,'go',{actor:1,x:2});
    const run=c.finish(3,suite.cases[0].checks);
    try{panel.addCase(run,{x:4})}catch(e){notes.push(/differs/.test(e.message))}
    notes.push(panel.suite().cases.length);
    panel.addCase(run,{x:4},{speed:1});
    notes.push(panel.suite().cases.length);
    const changed=panel.suite();changed.cases.length=0;
    notes.push(panel.suite().cases.length,suite.cases.length);
    panel.destroy();notes.push(host.childElementCount);
    const frozen=R.mount(host,{game,suite,lang:'en',frozen:fixed});
    try{frozen.addCase(run)}catch(e){notes.push(/Frozen/.test(e.message))}
    frozen.destroy();
    return notes;
  });
  assert.deepEqual(result,[true,false,false,false,true,2,3,3,2,0,true]);
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage({viewport:{width:1290,height:860},acceptDownloads:true,hasTouch:true});
    const issues=[];
    p.setDefaultTimeout(4500);
    p.on('pageerror',err=>issues.push(err.message));
    await p.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=url.pathname.slice(1)||'index.html';
      if(url.host!=='farm.invalid'||!Object.hasOwn(farm,file)){
        issues.push(url.href);return route.abort();
      }
      return route.fulfill({contentType:types[file.split('.').pop()]+';charset=utf-8',body:farm[file]});
    });
    const go=async lang=>{
      await p.goto('https://farm.invalid/?lang='+lang);
      await p.waitForSelector('#panel .score');
      assert.equal(await p.innerText('.score'),'37/45 → 45/45');
    };
    await go('zh');
    const moves=async keys=>{for(const key of keys)await p.keyboard.press(key)};
    await moves('1253312534');
    assert.match(await p.innerText('#owned'),/2 \/ 2/);
    await p.click('#record');
    assert.equal(await p.innerText('.score'),'37/46 → 46/46');
    assert.equal(await p.inputValue('.case'),'run-1-1');
    assert.match(await p.innerText('.instruction:nth-last-child(2)'),/扩田/);
    await p.click(action('prior'));assert.match(await p.innerText('.step span'),/9 \/ 10/);
    await p.click(action('next'));assert.match(await p.innerText('.step span'),/10 \/ 10/);
    const knobs='select[data-knob="price"]';
    await p.selectOption(knobs,'6');
    assert.equal(await p.innerText('.score'),'37/46 → 37/46');
    await p.click(action('search'));
    const data=await download(p,action('runs'));
    assert.equal(R.score(data.plan,data).search.best.params.price,4);
    assert.deepEqual(R.simulate(game,data.plan),data);
    assert.equal(data.plan.suite.cases.at(-1).events.length,10);
    await p.click(action('use'));assert.equal(await p.inputValue(knobs),'4');
    await p.locator('.knob input').check();
    assert.equal(await p.inputValue(knobs),'6');
    assert.equal(await p.isDisabled(knobs),true);
    await p.click(action('search'));assert.equal(await p.locator(action('use')).count(),0);
    await p.locator('.knob input').uncheck();
    await p.click(action('apply'));
    assert.match(await p.innerText('#buy'),/6/);
    await moves('125312534');
    assert.match(await p.innerText('#bin'),/4 \/ 10/);
    assert.match(await p.innerText('#owned'),/1 \/ 2/);
    await p.click(action('restore'));
    assert.match(await p.innerText('#buy'),/6/);
    await p.click(action('apply'));
    assert.match(await p.innerText('#buy'),/4/);
    await moves('125312534125312531253');
    assert.match(await p.innerText('#ending strong'),/过冬/);
    await p.selectOption('#target','finish');
    await p.click('#record');
    const suite=await download(p,action('suite'));
    assert.equal(suite.cases.length,5);
    assert.equal(suite.cases.at(-1).checks[0].metric,'result');
    assert.equal(R.run(game,suite).summary.after,47);
    await p.click(action('discard'));
    assert.equal(await p.locator('.case option').count(),4);
    await p.click('#again');await moves('555555');
    assert.match(await p.innerText('#ending strong'),/霜降/);
    await p.selectOption('#opening','43');
    await p.tap('#sow');await p.tap('#night');await p.tap('#harvest');
    assert.match(await p.innerText('#bin'),/3 \/ 10/);
    await differentGame(p);
    for(const lang of ['zh','en']){
      await go(lang);
      for(const w of [320,375,390,640,960,961,1100,1440]){
        await p.setViewportSize({width:w,height:800});
        const overflow=await p.evaluate(()=>{
          const root=document.getElementById('panel').firstChild.shadowRoot;
          return [document.documentElement,...document.querySelectorAll('article,.deck,.stats,.tape,header'),
            ...root.querySelectorAll('section,.step,.knob,.bar,.pair')].filter(e=>e.scrollWidth>e.clientWidth+2)
            .map(e=>e.className||e.tagName);
        });
        assert.deepEqual(overflow,[],lang+' '+w+' '+overflow);
      }
    }
    assert.deepEqual(issues,[]);
    console.log('Portable panel and independent farm passed replay, price, record, restart, input, holdout, freeze and 16 layout checks.');
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
