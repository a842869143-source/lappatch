// Build first. Tests run in disposable, offline Chrome contexts. Do not read
// the user's clipboard or touch profiles, downloads or persistent storage.
'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const L=require('../physics.js'),P=require('../pit.js'),S=require('../lapset.js'),Lab=require('../lab.js');
const baseURL=pathToFileURL(resolve(__dirname,'../dist/LapPatch.html')).href;
const initial={params:P.presets[3],run:L.pack(L.demo)};
const errors=[];
async function open(browser,query='?lang=zh',options={},prepare){
  const p=await browser.newPage({
    offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce',...options
  });
  p.setDefaultTimeout(5200);
  p.on('pageerror',e=>errors.push(e.stack||e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network access: '+r.url())});
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.lastCopy=s}}}));
  if(prepare)await p.addInitScript(prepare);
  await p.goto(baseURL+query);
  await p.waitForSelector('#rows button',{state:'attached'});
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
async function snapshot(p){
  await p.click('#share');
  const link=await p.evaluate(()=>window.lastCopy);
  assert(!link.includes('PRIVATE'));
  return P.decode(new URL(link).hash,initial);
}
async function download(p,q){
  const event=p.waitForEvent('download');
  await p.click(q);
  const file=await event;
  const parts=[];
  for await(const chunk of await file.createReadStream())parts.push(chunk);
  return Buffer.concat(parts);
}
async function number(p,q,value){
  await p.fill(q,String(value));await p.locator(q).press('Enter');
}
const tab=n=>'[data-tab="'+n+'"]';
async function compare(p){
  assert.equal(await p.locator('.tabs [aria-selected=true]').getAttribute('aria-controls'),'checks');
  assert.equal(await p.inputValue('#sample'),'lateHold');
  assert.equal(await p.inputValue('#seek'),'374');
  assert.equal(await p.inputValue('#coast'),'69');
  assert.equal(await p.locator('#caseGrid .gain').count(),2);
  assert.equal(await p.locator('#caseGrid .loss').count(),1);
  assert.match(await p.textContent('#caseInfo'),/27.95%.*28.29%/);
  const state=await snapshot(p);
  assert.deepEqual(state,{base:L.unpack(S.examples[2].base),params:{...L.stock,coast:69},cut:0,frame:374,night:true,vs:'C'});
  await p.click('[data-diff=gain]');
  assert.equal(await p.inputValue('#seek'),'116');
  await p.click('[data-diff=gain]');
  assert.equal(await p.inputValue('#seek'),'374');
  await p.click('[data-diff=loss]');
  assert.deepEqual(await snapshot(p),state);
  await p.click('[data-cell="1-0"]');
  assert.equal(await p.inputValue('#seek'),'116');
  assert.equal(await p.inputValue('#cut'),'12');
  assert.deepEqual((await snapshot(p)).base,L.demo);
  await p.click('[data-cell="2-2"]');
  await number(p,'#test-coast',65);
  assert.equal((await snapshot(p)).vs,'');
  await number(p,'#test-coast',69);
  assert.equal((await snapshot(p)).vs,'C');
  await p.click('#findTune');
  await p.click('#close');
  await p.click('#findTune');
  await p.waitForSelector('#rangeSearch[aria-busy=false]');
  assert.match(await p.textContent('[data-try=near]'),/170.*72/);
  assert.match(await p.textContent('[data-try=wide]'),/184.*88.*83–93.*27\.68%.*9\.0%/);
  assert.match(await p.textContent('[data-try=near]'),/27\.9991%.*7\.4%/);
  assert.match(await p.textContent('.baseEffects'),/28\.29%.*7\.2%/);
  await p.click('.intervals summary');
  assert.equal(await p.locator('.intervals button').count(),16);
  await p.click('[data-turn="180"]');
  assert.equal(await p.inputValue('#test-coast'),'80');
  assert.equal(await p.locator('.caseRow .loss,.caseRow .miss').count(),0);
  await p.click('#undoSearch');
  assert.deepEqual(await snapshot(p),state);
  await p.click('#findTune');
  await p.click('[data-try=near]');
  assert.match(await p.textContent('#caseInfo'),/27.9991%/);
  assert.equal(await p.inputValue('#coast'),'72');
  assert.equal(await p.inputValue('#turn'),'170');
  await p.click('#lang');
  assert.match(await p.textContent('#caseScore'),/9\/9/);
  assert.equal(await p.locator('[data-cell][aria-pressed=true]').count(),1);
  await p.click('#undoSearch');
  assert.deepEqual(await snapshot(p),state);
  await p.click(tab(1));
  await p.click('#mapTune');
  await p.waitForSelector('#atlas[aria-busy=false]');
  await p.locator('#mapValue').press('ArrowRight');
  await p.click('#applyMap');
  const mapped=await snapshot(p);
  assert.equal(mapped.vs,'165-69-220');
  assert.equal(mapped.params.coast,70);
  await p.click('#poster');
  assert.equal(P.decode(new URL(await p.inputValue('#posterURL')).hash,initial).vs,mapped.vs);
  await p.click('#close');await p.click('#undoMap');
  assert.deepEqual(await snapshot(p),state);
  await p.close();
}

async function cards(p){
  const read=()=>p.inputValue('#posterURL');
  const expected=Lab.report(S.examples,{...L.stock,coast:69},true);
  await p.click('#tally');
  assert.equal(await read(),expected.markdown);
  assert.equal(await p.getAttribute('#print','width'),'1600');
  const png=await download(p,'#posterSave');
  assert.equal(png.readUInt32BE(16),1600);
  assert.equal(png.readUInt32BE(20),1275);
  await p.click('#posterLink');
  assert.equal(await p.evaluate(()=>window.lastCopy),expected.markdown);
  for(const gate of [0,1,2]){
    await p.click('[data-card="'+gate+'"]');
    const take=P.decode(new URL(await read()).hash,initial);
    assert.equal(take.frame,L.gates[gate].frame);
    assert.equal(take.vs,'C');
  }
  await p.click('[data-card="-1"]');
  assert.equal(await read(),expected.markdown);
  await p.click('#close');
  await number(p,'#test-turn',184);
  await number(p,'#test-coast',88);
  await p.click('#poster');
  const link=(await read()).match(/https:\/\/[^)]+/)[0];
  assert(link.endsWith('setup=184-88-220'));
  await p.goto(baseURL+new URL(link).search);
  assert.equal(await p.inputValue('#test-turn'),'184');
  assert.match(await p.textContent('#caseScore'),/9\/9/);
  await p.goto(baseURL+'?lang=en&lab=suite&setup=500-20-1');
  assert.equal(await p.inputValue('#test-coast'),'69');
  assert.match(await p.textContent('#toast'),/Invalid/);
  await p.click('#manage');
  const items=Array.from({length:7},(_,cut)=>({...S.examples[0],base:'N480',cut}));
  items.push(S.examples[2]);
  await p.setInputFiles('#readSet',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(S.encode(items))});
  await p.click('#mergeSet');
  await p.click('#close');
  await p.click('[data-diff=loss]');
  assert.equal(await p.locator('[data-cell="7-2"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#caseGrid').evaluate(el=>{
    const bottom=el.querySelector('[data-cell="7-2"]').getBoundingClientRect().bottom;
    return el.scrollTop>0&&bottom<=el.getBoundingClientRect().bottom;
  }),true);
  for(const width of [360,950,1366]){
    await p.setViewportSize({width,height:768});
    await p.waitForFunction(()=> {
      const el=document.getElementById('sample'),s=getComputedStyle(el);
      const c=document.createElement('canvas').getContext('2d');
      c.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
      return el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)>=c.measureText(el.selectedOptions[0].text).width;
    });
  }
  await p.setViewportSize({width:320,height:568});
  await p.click('#tally');
  assert.equal(await read(),Lab.report(items,{...L.stock,coast:69},false).markdown);
  assert.doesNotMatch(await read(),/L69|https|N480/);
  assert.equal(await p.locator('#sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  const long=await download(p,'#posterSave');
  assert.equal(long.readUInt32BE(20),1925);
  await p.close();
}

async function library(p){
  const file=data=>({name:'LapPatch-laps.json',mimeType:'application/json',buffer:Buffer.from(data)});
  const rows=()=>p.locator('#caseGrid [data-lap]').count();
  await p.click('#pinLap');
  assert.equal(await rows(),1);
  await p.click('#pinLap');
  assert.equal(await rows(),1);
  await p.reload();
  await p.click(tab(3));
  assert.equal(await rows(),1);
  await p.click('#manage');
  const first=await download(p,'#exportSet');
  assert.deepEqual(S.decode(first.toString()),[{...S.examples[0],frame:0}]);
  for(const data of ['{','a'.repeat(32769),S.encode([S.examples[1]]).replace('220','221.5')]){
    await p.setInputFiles('#readSet',file(data));
    await p.waitForFunction(()=>document.querySelector('#slotMessage').textContent.includes('32 KiB'));
    assert.equal(await p.locator('#mergeSet').count(),0);
  }
  await p.setInputFiles('#readSet',file(S.encode(S.examples)));
  await p.waitForSelector('#mergeSet');
  assert.equal(await rows(),1);
  await p.click('#mergeSet');
  assert.equal(await rows(),3);
  const exported=S.decode((await download(p,'#exportSet')).toString());
  assert.deepEqual(exported.slice(1),S.examples.slice(1));
  const extra=Array.from({length:7},(_,i)=>({...S.examples[0],cut:1+i}));
  await p.setInputFiles('#readSet',file(S.encode(extra)));
  await p.waitForFunction(()=>document.querySelector('#slotMessage').textContent.includes('8'));
  assert.equal(await rows(),3);
  await p.click('[data-remove="2"]');
  await p.click('#keepOne');
  assert.equal(await rows(),3);
  await p.click('[data-restore="2"]');
  assert.equal(await p.inputValue('#seek'),'374');
  assert.equal(await p.inputValue('#coast'),'65');
  assert.equal(await p.getAttribute('#light','aria-pressed'),'true');
  await p.click('#manage');
  await p.click('[data-remove="1"]');await p.click('#deleteOne');
  assert.equal(await rows(),2);
  await p.click('#close');
  await p.selectOption('#sample','demo');
  await p.click(tab(1));
  const note='PRIVATE\n~~~\n![avoid](https://example.invalid/note)\n~~~~~\n# fake';
  await p.fill('#note',note);
  await p.click(tab(2));
  const md=(await download(p,'#saveTask')).toString();
  assert.ok(md.includes('~~~~~~text\n'+note+'\n~~~~~~\n'));
  assert(md.indexOf('node check.cjs')>md.lastIndexOf('~~~~~~'));
  await p.click('#copy');
  assert.equal(await p.evaluate(()=>window.lastCopy),md);
  const archive=(await download(p,'#handoffZip')).toString();
  assert(archive.includes(md));
  // A stored lap's data must not leak into garage.js or the task.
  // One synthetic lap is also bundled as source code in every export.
  const take=await snapshot(p);
  assert.deepEqual(take.base,L.demo);
  assert(!md.includes(S.examples[2].base));
  const local=await p.evaluate(key=>localStorage.getItem(key),Lab.key);
  assert(!local.includes('PRIVATE'));
  await p.close();
}

async function paste(p){
  await p.click(tab(1));await p.fill('#note','PRIVATE');
  const link='https://a842869143-source.github.io/lappatch/?lang=zh#r=N480&p=165-69-220&vs=172-76-220&cut=2&f=116&night=1';
  const original=p.url();
  await p.click('#guide');await p.click('[data-do=lib]');
  await p.click('#pasteLink summary');
  await p.fill('#readLink','https://example.invalid/?lang=en#r=L480');
  assert.equal(await p.isDisabled('#openLink'),true);
  await p.fill('#readLink',link);
  assert.match(await p.textContent('#linkCheck'),/165-69-220.*116/);
  assert.equal(await p.inputValue('#seek'),'0');
  await p.click('#openLink');
  assert.equal(await p.inputValue('#seek'),'116');
  assert.equal(await p.inputValue('#sample'),'shared');
  assert.equal(await p.inputValue('#note'),'PRIVATE');
  assert.equal((await snapshot(p)).vs,'172-76-220');
  assert.equal(await p.locator('html').getAttribute('lang'),'en');
  assert.equal(p.url(),original);
  await p.click(tab(3));await p.click('#manage');await p.click('#pasteLink summary');
  await p.fill('#readLink','?lab=suite&setup=184-88-220');
  assert.match(await p.textContent('#linkCheck'),/9\/9/);
  await p.locator('#readLink').press('Enter');
  assert.equal(await p.inputValue('#turn'),'184');
  assert.match(await p.textContent('#caseScore'),/9\/9/);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),Lab.key),null);
  assert.equal(p.url(),original);
  await p.close();
}
async function trial(p){
  await p.click(tab(1));
  await p.click('#match');
  assert.equal(await p.inputValue('#coast'),'65');
  assert.match(await p.textContent('#useHint'),/65.*49/);
  await p.click('#useHint');
  assert.equal((await snapshot(p)).vs,'C');
  assert.equal(await p.inputValue('#coast'),'49');
  await p.click('#revert');
  assert.equal(await p.inputValue('#coast'),'65');
  await p.fill('#note','反打慢');await p.click('#match');
  assert.equal(await p.isVisible('#useHint'),false);
  assert.match(await p.textContent('#advice'),/反打/);
  await number(p,'#coastVal',69);
  await p.click(tab(0));
  await p.click('#rows button:first-child');
  await p.click('#customRow');
  const tune=await snapshot(p);
  assert.equal(tune.params.coast,69);
  await p.goto(baseURL+'?lang=zh#r='+L.pack(L.demo)+'&p=165-65-220&cut=12&f=116');
  await p.waitForFunction(()=>document.querySelector('#seek').value==='116');
  await p.click('#poster');
  assert.equal(P.decode(new URL(await p.inputValue('#posterURL')).hash,initial).vs,'S');
  await p.click('#close');
  await p.click('#split');
  await p.selectOption('#rival','0');
  await p.click('#split');
  assert.match(await p.textContent('#early'),/B \/ C/);
  await p.click(tab(2));
  assert.match(await p.inputValue('#brief'),/Reference S.*\n[\s\S]*Release sweep B \/ C/);
  assert.equal((await snapshot(p)).vs,'');
  await p.close();
}
async function drive(p){
  const t0=new Date('2026-12-11T00:00:00Z');
  await p.clock.install({time:t0});
  await p.clock.pauseAt(new Date(t0.getTime()+4000));
  const ff=n=>p.clock.fastForward(n);
  const frame=()=>p.inputValue('#seek');
  await p.keyboard.press('?');
  await p.click('[data-do=drive]');
  await ff(2400);
  assert.equal(await frame(),'0');
  assert.equal(await p.isVisible('#left'),true);
  assert.equal(await p.isVisible('#ahead.guided'),true);
  assert.equal(await p.isVisible('#left.suggested'),true);
  await p.keyboard.press('h');
  assert.equal(await p.isVisible('.projected'),false);
  assert.equal(await p.inputValue('#seek'),'0');
  await p.keyboard.press('h');
  await p.focus('#left');
  await p.keyboard.down('Space');await ff(500);await p.keyboard.up('Space');
  assert.equal(await frame(),'30');
  assert.equal(await p.isVisible('#ahead.safe'),true);
  await p.click('#pauseDrive');await ff(1500);
  assert.equal(await frame(),'30');
  await p.click('#play');await ff(8100);
  assert.equal(await frame(),'480');
  const input=await snapshot(p);
  assert.equal(input.base[0],-1);
  assert.equal(input.base[30],0);
  const run=L.simulate(input.base,input.params),miss=run.hits.indexOf(false);
  assert.ok(miss>=0);
  await p.click('#retryMiss');
  const fork=L.gates[miss].frame-102;
  await ff(1100);
  assert.equal(Number(await frame()),fork);
  await p.keyboard.press('Escape');
  assert.equal(await frame(),'480');
  await p.goto(baseURL+'?lang=zh#r=N480&cut=0&p=165-65-220&f=240');
  await p.waitForFunction(()=>document.querySelector('#seek').value==='240');
  assert.equal(await p.inputValue('#sample'),'shared');
  await p.selectOption('#sample','own');
  assert.deepEqual((await snapshot(p)).base,input.base);
  await p.focus('#seek');await p.keyboard.press('k');await ff(1000);
  assert.equal(await frame(),'60');
  await p.keyboard.press('k');await p.keyboard.press('2');
  assert.equal(await frame(),'240');
  await p.click('#drive');
  const url=p.url();
  await p.evaluate(()=>location.hash='r=L480&cut=0&f=240');
  await p.waitForFunction(u=>location.href===u,url);
  await p.click('#cancelDrive');
  assert.equal(await frame(),'240');
  await p.close();
}
async function skippedPaints(p){
  const time=new Date('2026-12-11T00:00:00Z');
  await p.clock.install({time});
  await p.clock.pauseAt(new Date(time.getTime()+4000));
  // Inputs and a pause can arrive while requestAnimationFrame has no
  // opportunity to draw. Keep the tick sequence as delivered.
  await p.evaluate(()=>{
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=cb=>{window.late=cb;return 0};
    window.nextPaint=()=>{window.requestAnimationFrame=raf;window.late(performance.now())};
    document.getElementById('drive').click();
  });
  await p.keyboard.down('ArrowLeft');
  await p.clock.fastForward(300);
  await p.keyboard.up('ArrowLeft');
  await p.clock.fastForward(100);
  await p.keyboard.down('ArrowRight');
  await p.clock.fastForward(250);
  await p.keyboard.up('ArrowRight');
  await p.clock.fastForward(150);
  await p.evaluate(()=>{window.nextPaint();document.getElementById('play').click()});
  assert.equal(L.pack((await snapshot(p)).base),'L18.N6.R15.N441');
  await p.evaluate(()=>{
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=()=>0;
    window.resumePaints=()=>{window.requestAnimationFrame=raf};
    document.getElementById('drive').click();
  });
  await p.keyboard.down('d');
  await p.clock.fastForward(250);
  await p.evaluate(()=>document.getElementById('pauseDrive').click());
  assert.equal(await p.inputValue('#seek'),'15');
  await p.keyboard.up('d');
  await p.clock.fastForward(900);
  await p.evaluate(()=>{window.resumePaints();document.getElementById('play').click()});
  await p.clock.fastForward(100);
  await p.click('#play');
  assert.equal(L.pack((await snapshot(p)).base),'R15.N465');
  await p.close();
}

async function fallback(p){
  await p.click('#pinLap');
  assert.match(await p.textContent('#setNotice'),/JSON/);
  await p.click('#manage');
  assert.equal(S.decode((await download(p,'#exportSet')).toString()).length,1);
  await p.click('#close');
  await p.click('#findTune');
  await p.waitForSelector('#rangeSearch[aria-busy=false]');
  assert.equal(await p.locator('[data-try]').count(),0);
  assert.match(await p.textContent('#answers'),/No setup/);
  await p.close();
}
async function mobile(p){
  const tap=s=>p.locator(s).tap();
  for(const lang of ['zh','en']){
    await p.goto(baseURL+'?lang='+lang+'&lab=suite');
    for(const [width,height] of [[320,568],[375,667],[390,844],[844,390]]){
      await p.setViewportSize({width,height});
      const verify=async()=>{
        const report=await p.evaluate(()=>{
          const over=[];
          const doc=document.documentElement;
          if(doc.scrollWidth>doc.clientWidth+1)over.push('document');
          const elements=document.querySelector('dialog[open]')?'#sheet, #sheet button, #rangeSearch':
            '.tabs,.plotheader,.transport,.caseRow,.caseRow button,#caseDial,.timingLab,nav,.vehicle,button:not([hidden])';
          for(const el of document.querySelectorAll(elements)){
            if(el.offsetWidth&&el.scrollWidth>el.clientWidth+2)over.push(el.id||el.className||el.textContent.slice(0,20));
          }
          return over;
        });
        assert.deepEqual(report,[],lang+' '+width+' '+JSON.stringify(report));
      };
      await verify();
      await tap('#findTune');
      await p.waitForSelector('#rangeSearch[aria-busy=false]');
      await verify();await tap('#close');
      await tap('#manage');await verify();await tap('#close');
      await tap('#tally');await verify();await tap('[data-card="2"]');await verify();await tap('#close');
      if(await p.isVisible('#more'))await tap('#more');
      await tap('#share');
      assert((await p.evaluate(()=>window.lastCopy)).includes('f=374'));
    }
    await p.setViewportSize({width:390,height:844});
    await tap('[data-cell="1-0"]');
    assert.equal(await p.inputValue('#seek'),'116');
    await tap('#drive');await tap('#left');
    await p.waitForFunction(()=>document.querySelector('#seek').value>0);
    await tap('#cancelDrive');
    assert.equal(await p.inputValue('#seek'),'116');
  }
  await p.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await compare(await open(browser,'?lang=zh&lab=suite'));
    await cards(await open(browser,'?lang=zh&lab=suite'));
    await library(await open(browser));
    await paste(await open(browser,'?lang=en'));
    await trial(await open(browser));
    await drive(await open(browser));
    await skippedPaints(await open(browser));
    await fallback(await open(browser,'?lang=en#r=N480&cut=0',{},()=>{
      Object.defineProperty(window,'localStorage',{get(){throw Error('Unavailable')}});
    }));
    await mobile(await open(browser,'?lang=zh&lab=suite',{hasTouch:true,isMobile:true,deviceScaleFactor:2}));
    assert.deepEqual(errors,[]);
    console.log('Passed retest search, custom reference, storage, import/export, handoff, keyboard, recovery and touch checks.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
