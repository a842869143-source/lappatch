// Source over HTTP and the exact release files must play the same six nights.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const G=require('../examples/noodle/game.js');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const suite=require('../examples/noodle/suite.json');
const packed=require('../build.cjs').noodleProject();
const issues=[];
const types={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json'};
const source={};
for(const name of ['index.html','noodle.js','game.js','art.js','noodle.css','suite.json']){
  source['examples/noodle/'+name]=fs.readFileSync(path.join(__dirname,'../examples/noodle',name));
}
for(const name of ['report.js','replay.js']){
  source['skills/xqc-playtest/scripts/'+name]=fs.readFileSync(path.join(__dirname,'../skills/xqc-playtest/scripts',name));
}

async function setup(browser,release){
  const ctx=await browser.newContext({viewport:{width:release?390:1280,height:860},
    hasTouch:true,locale:'en-US',reducedMotion:'reduce',acceptDownloads:true});
  ctx.setDefaultTimeout(5000);
  ctx.on('weberror',e=>issues.push(e.error().message));
  ctx.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
  await ctx.route('**/*',route=>{
    const url=new URL(route.request().url()), key=url.pathname.slice(1);
    const files=release?packed:source;
    if(url.host!=='noodle.invalid'||!Object.hasOwn(files,key)||(release&&key==='suite.json')){
      issues.push('Unexpected request '+url.href);
      return route.abort();
    }
    return route.fulfill({contentType:types[key.split('.').at(-1)]+';charset=utf-8',body:files[key]});
  });
  const p=await ctx.newPage();
  await p.goto('https://noodle.invalid/'+(release?'index.html':'examples/noodle/index.html?lang=zh'));
  await p.waitForSelector('#showReport:enabled',{state:'attached'});
  assert.equal(await p.innerText('#title'),release?'Midnight Noodles':'四分钟面馆');
  assert.equal(await p.innerText('#score'),'114/150 → 150/150');
  assert.match(await p.textContent('#finding'),/100\/100.*6/);
  assert.match(await p.getAttribute('#archive','href'),/\/Noodle\.zip$/);
  assert.equal(await p.isVisible('#saveReport'),!release);
  assert.equal(await p.isVisible('#bill'),false);
  return p;
}

async function download(p,selector,name){
  const [file]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
  assert.equal(file.suggestedFilename(),name);
  const chunks=[];
  for await(const chunk of await file.createReadStream())chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function verifyReceipt(p,seed,events,sales){
  assert.ok(await p.isVisible('#bill'));
  assert.ok(await p.isDisabled('#wait'));
  assert.equal(await p.locator('.meal:enabled').count(),0);
  assert.equal(await p.locator('#route li').count(),events.length);
  assert.equal(await p.textContent('#cash'),'¥'+sales[1]);
  assert.equal(await p.getAttribute('#message','data-end'),sales[1]===36?'win':'loss');
  assert.deepEqual(await p.locator('#comparisons td:nth-child(2)').allTextContents(),sales.map(n=>'¥'+n));
  const own=JSON.parse(await download(p,'#record','noodle-night-'+(seed+1)+'.json'));
  assert.equal(own.cases.length,1);
  const route=own.cases[0];
  assert.equal(route.source,'recorded');
  assert.equal(route.seed,seed);
  assert.equal(route.steps,4);
  assert.deepEqual(route.events,events);
  for(const [grace,earned] of sales.entries()){
    const frames=R.trace(G,{grace},route);
    assert.ok(G.balanced(frames));
    assert.equal(frames.at(-1).earned,earned);
    assert.equal(frames.at(-1).caught,earned===36);
  }
  const data=R.simulate(G,R.plan(own));
  assert.equal(R.checkDefaults(G,data),true);
  assert.equal(R.score(data.plan,data).summary.after,sales[1]===36?3:1);
}

async function layout(p){
  for(const width of [320,360,380,390,480,600,601,768,800,801,1000,1001,1280]){
    await p.setViewportSize({width,height:830});
    const problems=await p.evaluate(()=>{
      const boxes=[document.documentElement,...document.querySelectorAll(
        'header,#shop,#rules,#station,.slip,.timeRow,#service,.actions,#bill,.accounts,.export,#lab,.labBody,summary')];
      const bad=boxes.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2)
        .map(e=>[e.id||e.className||e.tagName,e.scrollWidth-e.clientWidth]);
      const box=id=>document.getElementById(id).getBoundingClientRect();
      if(box('title').right>box('station').left)bad.push('title overlaps clock');
      if(box('rules').bottom>box('orders').top+8)bad.push('rules overlap meals');
      for(const b of document.querySelectorAll('.meal,.actions button,#record')){
        const r=b.getBoundingClientRect();
        if(r.width && (r.left<0||r.right>innerWidth+1||r.height<40))bad.push('touch '+b.id);
      }
      return bad;
    });
    assert.deepEqual(problems,[],'Layout at '+width+'px · '+JSON.stringify(problems));
  }
}

async function report(p){
  if(!await p.isVisible('#saveReport'))await p.tap('#lab summary');
  const html=await download(p,'#saveReport','midnight-noodles.html');
  const viewer=await p.context().newPage();
  await viewer.setViewportSize({width:1280,height:800});
  await viewer.setContent(html);
  await viewer.waitForSelector('#point');
  const measurements=await viewer.locator('#measurements').textContent();
  const data=JSON.parse(measurements);
  assert.equal(data.rules.length,150);
  assert.equal(data.cases.length,42);
  assert.ok(!data.cases.some(c=>c.source==='recorded'));
  assert.equal(await viewer.inputValue('#point'),'1');
  await viewer.selectOption('#point','4');
  assert.match(await viewer.textContent('#score'),/114\/150→144\/150/);
  await viewer.click('[data-tone=l]');
  assert.equal(await viewer.locator('.rule').count(),6);
  await viewer.selectOption('#role','verify');
  assert.equal(await viewer.locator('.rule').count(),4);
  assert.match(await viewer.innerText('#case'),/^s[2-5]-reverse /);
  assert.equal(await viewer.innerText('#name'),'caught-4');
  await viewer.close();
  const [popup]=await Promise.all([p.waitForEvent('popup'),p.click('#showReport')]);
  await popup.waitForSelector('#point');
  assert.equal(await popup.textContent('#measurements'),measurements);
  await popup.close();
}

async function keyboard(p){
  const keys=async s=>{for(const k of s)await p.keyboard.press(k)};
  // Paid tickets, key-repeat and inputs after closing cannot mutate the tape.
  await keys('11');
  assert.equal(await p.textContent('#clock'),'23:57');
  await p.keyboard.down('w');await p.keyboard.down('w');await p.keyboard.up('w');
  assert.equal(await p.textContent('#clock'),'23:58');
  await keys('r12w3w');
  await verifyReceipt(p,0,[[1,'serve',0],[2,'serve',1],[3,'wait'],[4,'serve',2]],[21,36,36]);
  assert.match(await p.textContent('#takeaway'),/¥15/);
  await layout(p);
  await keys('r32');
  assert.equal(await p.textContent('#serve1 .serve span'),'试做');
  await keys('11w');
  await verifyReceipt(p,0,[[1,'serve',2],[2,'serve',1],[3,'serve',0],[4,'wait']],[27,27,36]);
  assert.match(await p.textContent('#takeaway'),/2 分钟/);
  await report(p);
  await keys('n');
  assert.equal(await p.textContent('#night'),'第 2 夜');
  assert.ok(await p.isDisabled('#record'));
  assert.equal(await p.locator('#route li').count(),0);
  await p.click('#language');
  await p.waitForSelector('#showReport:enabled');
  assert.equal(await p.textContent('#title'),'Midnight Noodles');
}

async function touch(p){
  const tap=id=>p.tap('#'+id);
  await tap('serve3');await tap('serve2');await tap('serve1');await tap('wait');
  await verifyReceipt(p,0,[[1,'serve',2],[2,'serve',1],[3,'serve',0],[4,'wait']],[27,27,36]);
  await report(p);
  await layout(p);
  await p.setViewportSize({width:320,height:730});
  await tap('retry');
  for(let seed=0;seed<6;seed++){
    assert.equal(await p.textContent('#night'),'Night '+(seed+1));
    assert.equal(await p.textContent('#clock'),'23:56');
    const perfect=suite.cases.find(c=>c.id==='s'+seed+'-perfect');
    for(const [minute,,seat] of perfect.events){
      assert.equal(await p.textContent('#serve'+(seat+1)+' time'),'23:'+(56+minute));
      await tap('serve'+(seat+1));
    }
    assert.equal(await p.textContent('#clock'),'23:59');
    await verifyReceipt(p,seed,perfect.events,[36,36,36]);
    await tap('another');
  }
  assert.equal(await p.textContent('#night'),'Night 1');
  for(let i=0;i<4;i++)await tap('wait');
  await verifyReceipt(p,0,[[1,'wait'],[2,'wait'],[3,'wait'],[4,'wait']],[0,0,0]);
}

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const release of [false,true]){
      const p=await setup(browser,release);
      await (release?touch:keyboard)(p);
      await p.context().close();
    }
    assert.deepEqual(issues,[]);
    console.log('Midnight Noodles · source + release · keyboard + touch · 26 layouts · six nights · recorded receipts and offline reports agree');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
