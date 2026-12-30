// Optional end-to-end checks. Build first, then run with Playwright and Chrome.
'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const L=require('../physics.js'),P=require('../pit.js');
const url=pathToFileURL(resolve(__dirname,'../dist/LapPatch.html')).href+'?lang=zh';
const initial={params:P.presets[3],run:L.pack(L.demo)};
const errors=[];

async function open(browser,options={}){
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1366,height:768},...options});
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  // Never touch the developer's clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    value:{writeText:async s=>{window.lastCopy=s}}
  }));
  await page.goto(url);
  await page.waitForSelector('#rows button');
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function state(page){
  await page.click('#share');
  const link=new URL(await page.evaluate(()=>window.lastCopy));
  assert.equal(link.origin,'https://a842869143-source.github.io');
  assert.equal(link.pathname,'/lappatch/');
  assert.ok(!link.href.includes('LOCAL_ONLY'));
  return P.decode(link.hash,initial);
}
async function bench(page){
  const click=q=>page.click(q);
  await click('[data-tab="1"]');
  await page.fill('#note','LOCAL_ONLY');
  await click('[data-tab="0"]');
  await click('#light');
  await click('#early');
  assert.deepEqual(await state(page),{base:L.demo,params:P.presets[3],cut:12,frame:116,vs:'B',night:true});
  assert.match(await page.textContent('#duelReadout'),/26\.55%.*28\.31%/);
  assert.equal(await page.locator('#bars .difference').count(),1);
  await click('#minus');
  assert.equal(await page.inputValue('#cut'),'11');
  assert.match(await page.textContent('#duelReadout'),/24\.67%.*26\.48%/);
  await click('#plus');
  await click('#poster');
  const evt=page.waitForEvent('download');
  await click('#posterSave');
  const file=await evt;
  assert.equal(file.suggestedFilename(),'LapPatch-B-C-gate-1.png');
  const parts=[];
  for await(const chunk of await file.createReadStream())parts.push(chunk);
  const image=Buffer.concat(parts);
  assert.equal(image.toString('ascii',1,4),'PNG');
  assert.equal(image.readUInt32BE(16),1600);
  assert.equal(image.readUInt32BE(20),1440);
  for(const [i,gate] of L.gates.entries()){
    await click('[data-card="'+i+'"]');
    const href=await page.inputValue('#posterURL');
    assert.ok(!href.includes('LOCAL_ONLY'));
    assert.equal(P.decode(new URL(href).hash,initial).frame,gate.frame);
  }
  await click('#posterLink');
  const jump=new URL(await page.evaluate(()=>window.lastCopy));
  await click('#close');
  await click('#restore');
  await click('#light');
  await page.goto(url+jump.hash);
  await page.waitForFunction(()=>document.querySelector('#seek').value==='374');
  assert.equal(await page.inputValue('#note'),'LOCAL_ONLY');
  assert.equal(await page.inputValue('#cut'),'12');
  assert.equal(await page.getAttribute('#light','aria-pressed'),'true');
  assert.equal(await page.getAttribute('#split','aria-pressed'),'true');
  await page.selectOption('#rival','1');
  assert.equal((await state(page)).vs,'A');
  await click('#lang');
  assert.equal((await state(page)).frame,374);
  await click('[data-drill="tune"]');
  assert.match(await page.textContent('#duoScore'),/3\/3.*1\/3/);
  await click('#mapTune');
  await page.waitForSelector('#atlas[aria-busy="false"]');
  assert.equal(await page.textContent('#mapRange'),'69–381 ms');
  await page.fill('#msOut','68');
  assert.equal(await page.inputValue('#mapValue'),'68');
  assert.match(await page.textContent('#mapVerdict'),/First miss at 12/);
  await page.fill('#msOut','69');
  assert.match(await page.textContent('#mapVerdict'),/All cuts pass/);
  await page.fill('#msOut','651');
  assert.equal(await page.isDisabled('#applyMap'),true);
  await page.locator('#msOut').press('Enter');
  assert.equal(await page.inputValue('#msOut'),'69');
  await page.fill('#cutOut','13');
  assert.equal(await page.textContent('#mapRange'),'88–381 ms');
  assert.equal(await page.inputValue('#mapCut'),'13');
  await page.locator('#mapCut').press('End');
  assert.equal(await page.inputValue('#cutOut'),'18');
  assert.equal(await page.textContent('#mapRange'),'209–381 ms');
  await page.locator('#mapCut').press('Home');
  assert.equal(await page.textContent('#mapRange'),'30–381 ms');
  await click('#close');
  assert.equal(await page.inputValue('#coast'),'65');
  await click('#mapTune');
  await click('#nearest');
  assert.match(await page.textContent('#mapCost'),/1\/3 → 3\/3.*6\.4% → 6\.9%/);
  await click('#applyMap');
  const solved=await state(page);
  assert.equal(solved.params.coast,69);
  assert.equal(solved.vs,'C');
  assert.equal(solved.frame,116);
  assert.match(await page.textContent('#duoScore'),/Cleared/);
  assert.match(await page.inputValue('#brief'),/node check\.cjs --map/);
  await click('#undoMap');
  assert.equal(await page.inputValue('#coast'),'65');
  assert.equal(await page.getAttribute('#split','aria-pressed'),'false');
  await page.locator('#turn').press('ArrowRight');
  assert.doesNotMatch(await page.textContent('#duoScore'),/Cleared/);
  await page.goto(url+'#r=N480&p=165-65-220');
  await page.waitForSelector('#cut:disabled');
  await click('#openMap');
  await page.waitForSelector('#atlas[aria-busy="false"]');
  assert.equal(await page.isDisabled('#nearest'),true);
  assert.match(await page.textContent('#mapRange'),/没有/);
  await click('#close');
  await page.goto(url+'#r=N1&cut=99');
  await page.waitForSelector('#toast');
  assert.equal(await page.inputValue('#sample'),'demo');
  await page.close();
}
async function driving(page){
  const clock=page.clock,t0=new Date('2026-01-02T00:00:00Z');
  await clock.install({time:t0});
  await clock.pauseAt(new Date(t0.getTime()+5000));
  const click=q=>page.click(q);
  const frame=async()=>Number(await page.inputValue('#seek'));
  await click('#early');
  await click('#speed');await click('#speed');
  assert.equal(await page.textContent('#speed'),'0.25×');
  await click('#play');
  await clock.fastForward(1000);
  assert.equal(await frame(),131);
  await click('#play');
  await click('#takeover');
  await clock.fastForward(800);
  assert.equal(await frame(),131);
  await click('#cancelDrive');
  assert.equal(await frame(),131);
  assert.equal((await state(page)).vs,'B');
  await click('[data-drill="rescue"]');
  await clock.fastForward(800);
  assert.equal(await frame(),300);
  assert.equal(await page.isDisabled('#poster'),true);
  await page.keyboard.down('ArrowLeft');
  await clock.fastForward(780);
  await page.keyboard.up('ArrowLeft');
  assert.ok([346,347].includes(await frame()));
  await click('#pauseDrive');
  const at=await frame();
  await clock.fastForward(1000);
  assert.equal(await frame(),at);
  await click('#play');
  await clock.fastForward(2600);
  assert.equal(await frame(),480);
  const take=await state(page);
  const original=L.unpack('N35.L27.N84.R53.N281');
  assert.deepEqual(take.base.slice(0,300),original.slice(0,300));
  assert.equal(take.base[300],-1);
  assert.equal(L.simulate(take.base,take.params).score,3);
  assert.equal(take.night,true);
  assert.equal(take.cut,0);
  await click('#takeover');
  assert.equal(await frame(),300);
  await page.keyboard.press('Escape');
  assert.equal(await frame(),480);
  await page.selectOption('#sample','previous');
  assert.deepEqual((await state(page)).base,original);
  await click('#drive');
  await clock.fastForward(340);
  await click('#cancelDrive');
  assert.deepEqual((await state(page)).base,original);
  await page.close();
}
async function mobile(page){
  const click=s=>page.locator(s).tap();
  for(const [width,height] of [[390,844],[320,568],[844,390]]){
    await page.setViewportSize({width,height});
    await click('[data-drill="split"]');
    for(const selector of ['#poster','#openMap']){
      await click(selector);
      await page.waitForSelector(selector==='#poster'?'#print':'#atlas[aria-busy="false"]');
      assert.equal(await page.evaluate(()=>document.querySelector('#sheet').scrollWidth<=document.querySelector('#sheet').clientWidth),true);
      await click('#close');
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await page.setViewportSize({width:390,height:844});
  await click('[data-drill="rescue"]');
  await click('#left');
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>300);
  await click('#cancelDrive');
  assert.equal(await page.inputValue('#seek'),'300');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await bench(await open(browser));
    await driving(await open(browser));
    await mobile(await open(browser,{hasTouch:true,isMobile:true,deviceScaleFactor:2}));
    assert.deepEqual(errors,[]);
    console.log('Passed split, timing, card, links, map, rollback, clocks, takeover, retry and touch checks.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
