// The published, single HTML workbench must work without its original folder or a network.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const root=path.resolve(__dirname,'../dist');
const base=pathToFileURL(path.join(root,'Playtest.html')).href;
const issues=[];
const listen=p=>{
  p.setDefaultTimeout(4300);
  p.on('pageerror',err=>issues.push(err.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('Unexpected request '+r.url().split('?')[0])});
};
async function file(p,el){
  const [attachment]=await Promise.all([p.waitForEvent('download'),el.click()]);
  return fs.readFileSync(await attachment.path());
}
async function suite(p){
  await p.click('#export');
  const data=JSON.parse(await file(p,p.locator('#data')));
  await p.click('#close');
  return data;
}
async function load(p,game){
  await p.goto(base+'?lang=en&game='+game);
  await p.waitForSelector('#world');
}
async function report(ctx,data,point='1'){
  const p=await ctx.newPage();listen(p);
  await p.setContent(data.toString('utf8'));
  await p.waitForSelector('#point');
  assert.equal(await p.inputValue('#point'),point);
  await p.click('#lang');
  if(await p.isEnabled('#first'))await p.click('#first');
  else assert.ok(await p.locator('#atRule').isVisible());
  assert.ok(Number(await p.inputValue('#jump'))>=1);
  await p.close();
}
async function basic(ctx){
  const p=await ctx.newPage();listen(p);
  await load(p,'jump');
  await p.click('#learn');
  assert.equal(await p.locator('[data-lesson]').count(),4);
  await p.click('[data-lesson=orbit]');
  assert.equal(await p.innerText('#originalScore'),'4/4');
  for(const [n,count,total] of [[8,'1/5','4/12'],[7,'3/5','8/12'],[6,'5/5','12/12']]){
    await p.click('[data-delay="'+n+'"]');
    assert.equal(await p.innerText('#scanTotal'),count);
    assert.equal(await p.innerText('#combined'),total);
  }
  await p.click('[data-delay="8"]');await p.click('#bestAttempt');
  assert.equal(await p.getAttribute('[data-delay="6"]','aria-pressed'),'true');
  await p.click('#addAll');
  assert.equal(await p.innerText('.tally b'),'12/12');
  assert.equal(await p.locator('#pick option').count(),7);
  await p.click('#undo');assert.equal(await p.locator('#pick option').count(),3);
  await p.click('#redo');assert.equal(await p.locator('#pick option').count(),7);
  await p.click('#split');assert(await p.isVisible('#reference'));
  assert.equal(await p.evaluate(()=>['world','reference'].every(id=>{
    const c=document.getElementById(id);
    return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>0;
  })),true);
  await p.keyboard.press('Control+s');
  await p.fill('#setupTitle','Spacing <span id=needle>unsafe</span>');
  await p.press('#setupTitle','Enter');
  assert.equal(await p.locator('#needle').count(),0);
  await p.click('#close');
  await p.click('#baseNow');
  assert.equal((await p.innerText('.tally')).replace(/\s+/g,' '),'12/12 12/12');
  await p.keyboard.press('Control+z');
  assert.equal(await p.innerText('.tally b'),'12/12');
  await p.click('#shelf');await p.click('#demoReset');
  assert.equal(await p.locator('#pick option').count(),3);
  await p.click('#shelf');await p.click('#restore0');assert.equal(await p.locator('#pick option').count(),7);
  await p.click('#export');
  const raw=JSON.parse(await file(p,p.locator('#evidence')));
  assert.equal(R.score(raw.plan,raw).summary.after,12);
  await report(ctx,await file(p,p.locator('#htmlReport')));
  await p.click('#close');
  await p.reload(); // file URLs keep the initial game, drafts are per game
  await p.click('[data-game=orbit]');assert.equal(await p.locator('#pick option').count(),7);
  assert(await p.isVisible('#reference'));
  await p.click('#shelf');await p.click('#remove0');await p.click('#cancel');
  assert(await p.isVisible('#restore0'));await p.click('#remove0');await p.click('#allow');
  assert.equal(await p.locator('.stored article').count(),0);
  await p.click('#autosave');await p.click('#allow');assert(!await p.isChecked('#autosave'));
  await p.click('#close');
  await load(p,'orbit');assert.equal(await p.locator('#pick option').count(),3);
  await p.click('#shelf');await p.click('#autosave');await p.click('#close');
  await p.keyboard.press('Control+k');await p.fill('#commandText','duel');await p.press('#commandText','Enter');
  assert.equal(await p.getAttribute('[data-game=duel]','aria-pressed'),'true');
  await p.click('#scan');assert.equal(await p.locator('[data-tile]').count(),3);
  await p.click('#addAll');assert.equal(await p.locator('#pick option').count(),5);
  await p.click('#undo');
  await p.selectOption('#pick','2');
  await p.locator('#seek').fill('2');
  await p.click('#fork');
  for(const n of '1231')await p.keyboard.press(n);
  await p.waitForSelector('#retry');
  await p.click('#retry');assert.match(await p.innerText('#liveState'),/2 \/ 6/);
  await p.keyboard.press('Escape');
  const record=await suite(p),branch=record.cases.at(-1),source=record.cases[2];
  assert.deepEqual(branch.events.slice(0,2),source.events.slice(0,2));
  assert.deepEqual(branch.events.slice(2).map(e=>e[1]),['slash','guard','mend','slash']);
  assert.equal(branch.role,'verify');assert.equal(branch.seed,source.seed);
  assert.deepEqual(branch.checks,source.checks);
  await p.click('#scan');await p.click('#addAll');
  assert((await suite(p)).cases.slice(-2).every(r=>r.role==='verify'));
  await p.click('[data-game=prism]');await p.selectOption('#pick','2');await p.locator('#seek').fill('0');
  await p.click('#fork');
  assert(await p.locator('.shelf').evaluate(nav=>nav.inert));
  for(const i of '1234')await p.keyboard.press(i);
  assert.match(await p.innerText('#modal'),/Already used in tuning/);
  assert.equal(await p.locator('#pick option').count(),3);
  await p.click('#close');await p.selectOption('#pick','0');await p.click('#scan');await p.click('[data-tile="0"]');
  await p.click('#addOne');assert.equal(await p.locator('#pick option').count(),4);
  await p.click('[data-drop="3"]');await p.click('#removeTake');
  await p.click('#undo');assert.equal(await p.locator('#pick option').count(),4);
  await p.close();
}
async function guests(ctx){
  const p=await ctx.newPage();listen(p);
  await load(p,'duel');
  const original=await p.locator('#pick option').count();
  for(const [key,filename] of [['farm','Frost.zip'],['beacon','Beacon.zip'],['noodle','Noodle.zip'],['race','LapPatch.zip']]){
    await p.click('[data-guest="'+key+'"]');
    const frame=p.frameLocator('.guest iframe');
    const zip=await file(p,p.locator('#guestZip'));
    assert(zip.equals(fs.readFileSync(path.join(root,filename))),filename);
    if(key==='noodle'){
      await frame.locator('#wait').waitFor();
      await frame.locator('#wait').click();
      for(const key of '123')await frame.locator('body').press(key);
      assert.match(await frame.locator('#cash').innerText(),/36/);
      const player=JSON.parse(await file(p,frame.locator('#record')));
      assert.equal(player.cases[0].source,'recorded');
      assert.equal(player.cases[0].events.at(-1)[0],4);
      if(!(await frame.locator('#saveReport').isVisible()))await frame.locator('#lab summary').click();
      await report(ctx,await file(p,frame.locator('#saveReport')));
      await frame.locator('#home').click();
    }else if(key==='race'){
      await frame.locator('#view').waitFor();
      await frame.locator('#lang').click();
      await frame.locator('nav .word').click();
    }else{
      await frame.locator('select.case').waitFor();
      assert((await file(p,frame.locator('#archive'))).equals(zip));
      assert.equal(await frame.locator('html').getAttribute('lang'),'en');
      const host=frame.locator('#panel');
      await host.locator('details summary').click();
      await host.locator('[data-action=sweep]').click();
      await host.locator('.batchResult strong').waitFor();
      const batch=JSON.parse(await file(p,host.locator('[data-action=batch]')));
      assert.equal(batch.cases[0].checks.length,JSON.parse(fs.readFileSync(path.join(root,'../examples',key,'suite.json'))).cases[0].checks.length);
      await report(ctx,await file(p,host.locator('[data-action=batch-report]')));
      await report(ctx,await file(p,host.locator('[data-action=report]')));
      await frame.locator('a#language').click();
      await frame.locator('html[lang=zh-CN]').waitFor({state:'attached'});
      await frame.locator('select.case').waitFor();
      await frame.locator('#home').click();
    }
    await p.waitForSelector('.guest',{state:'detached'});
    assert.equal(await p.locator('#pick option').count(),original);
  }
  await p.click('#connect');await p.click('#ice');
  const lab=p.frameLocator('.guest iframe');
  await lab.locator('#panel .batchResult strong').waitFor();
  assert.match(await lab.locator('#panel .batchResult strong').innerText(),/5\/9/);
  await lab.locator('[data-action=extend]').click();
  assert.match(await lab.locator('#panel .score').innerText(),/55\/59/);
  await lab.locator('[data-action=search]').click();
  await lab.locator('[data-action=use]').click();
  assert.match(await lab.locator('#panel .score').innerText(),/59\/59/);
  await p.click('#backToLab');
  await p.click('#connect');await p.click('#harvest');await p.selectOption('#point','0');
  await report(ctx,await file(p,p.locator('#htmlReport')),'0');
  await p.click('#close');await p.close();
}
async function singleCase(ctx){
  const p=await ctx.newPage();listen(p);
  await load(p,'jump');
  await p.click('#shelf');await p.click('#demoReset');await p.click('#export');
  const html=await file(p,p.locator('#htmlReport'));
  const reportPage=await ctx.newPage();listen(reportPage);await reportPage.setContent(html.toString('utf8'));
  await reportPage.selectOption('#role','verify');await reportPage.click('#reproduce');
  const input=await file(reportPage,reportPage.locator('#caseDownload'));await reportPage.close();
  assert.equal(JSON.parse(input).cases[0].id,'control');
  await p.click('#close');
  await p.setInputFiles('#input',{name:'case.json',mimeType:'application/json',buffer:input});
  await p.click('#apply');
  assert.equal(await p.locator('#pick option').count(),1);
  assert.match(await p.locator('#pick option').textContent(),/Twin jumps/i);
  await p.click('#search');assert.match(await p.innerText('#advice'),/only contains verification/);
  const one=await suite(p);assert.equal(one.cases[0].role,'verify');
  assert.deepEqual(one.grid,require('../skills/xqc-playtest/assets/games/jump.js').suite.grid);
  await p.reload();assert.equal(await p.locator('#pick option').count(),4);
  await p.close();
}
async function largeRun(ctx){
  const p=await ctx.newPage();listen(p);
  p.setDefaultTimeout(15000);
  await load(p,'jump');
  await p.click('#shelf');await p.click('#demoReset');
  for(const index of ['0','1']){
    await p.selectOption('#pick',index);
    await p.click('#scan');await p.selectOption('#radius','4');await p.click('#addAll');
  }
  assert.equal(await p.locator('#pick option').count(),12);
  await p.click('#search');await p.click('#export');
  const data=await file(p,p.locator('#evidence'));
  assert(data.length<32*1024*1024);
  assert.equal(JSON.parse(data).plan.params.length,72);
  await p.click('#close');
  await p.setInputFiles('#input',{name:'extended.json',mimeType:'application/json',buffer:data});
  await p.waitForSelector('#point');
  assert.equal(await p.locator('#point option').count(),72);
  await p.click('#close');await p.click('#shelf');await p.click('#demoReset');await p.close();
}
async function privacyAndSizing(ctx){
  const p=await ctx.newPage();listen(p);
  await load(p,'jump');
  await p.click('[data-lock=grace]');await p.click('#search');await p.click('#export');
  assert.match(await p.innerText('#modal pre'),/--lock grace --search/);
  const pinned=JSON.parse(await file(p,p.locator('#evidence')));
  assert.deepEqual(pinned.plan.lock,['grace']);assert(pinned.plan.search);
  assert.equal(R.score(pinned.plan,pinned).search.tested,7);
  await p.click('#close');await p.click('#undo');
  await p.click('#scan');await p.click('[data-tile="3"]');await p.click('#addAll');
  assert.equal(await p.inputValue('#pick'),'1'); // +1 from late equals latest, already in the suite
  await p.click('#undo');
  await p.click('#scan');
  await p.selectOption('#radius','4');
  await p.click('#addAll');
  const prior=await suite(p);
  const derived=structuredClone(prior);derived.cases[0].id='private-action';
  await p.setInputFiles('#input',{name:'import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(derived))});
  await p.click('#apply');await p.click('[data-lock=grace]');
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('private-action')),false);
  await p.reload();
  assert.deepEqual(await suite(p),prior);
  const peer=await ctx.newPage();listen(peer);await load(peer,'jump');
  await p.click('[data-lock=grace]');
  await peer.click('[data-lock=lift]');
  assert.match(await peer.innerText('#workspaceStatus'),/Another tab/);
  await peer.click('#shelf');await peer.click('#resume');
  assert.deepEqual(await suite(peer),await suite(p));
  await peer.close();
  await p.click('#shelf');await p.click('#autosave');
  await p.click('#allow');
  const other=await ctx.newPage();listen(other);await load(other,'jump');await other.click('#shelf');
  await p.click('#autosave');await other.click('#autosave');
  await other.waitForSelector('#resume');
  assert.match(await other.innerText('#noteError'),/Another tab/);
  await other.click('#resume');await p.click('#close');
  assert.deepEqual(await suite(other),await suite(p));
  await other.close();
  for(const width of [320,375,390,510,600,768,961,1280]){
    await p.setViewportSize({width,height:716});
    for(const lang of ['en','zh']){
      if(!((await p.locator('html').getAttribute('lang')).startsWith(lang)))await p.click('#language');
      for(const id of ['commands','shelf','scan','export','practice']){
        await p.locator('#'+id).evaluate(e=>e.click());
        if(id==='scan')await p.selectOption('#radius','12');
        const bad=await p.evaluate(()=>{
          const items=document.querySelectorAll('dialog[open],.head,.timelineTools,.tiles,.savedActions,.hits,.scanHeading,.batchActions,.lessonControls');
          return [document.documentElement,...items].filter(node=>node.scrollWidth>node.clientWidth+2)
            .map(node=>(node.className||node.tagName)+' '+(node.scrollWidth-node.clientWidth));
        });
        assert.deepEqual(bad,[],lang+' '+width+'px #'+id+' '+bad.join(','));
        await p.keyboard.press('Escape');
      }
    }
  }
  await p.close();
}
async function main(){
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const ctx=await b.newContext({offline:true,viewport:{width:1270,height:830},hasTouch:true,locale:'en',reducedMotion:'reduce'});
    await basic(ctx);console.log('Timing windows, checkpoints, takeover, report and move alternatives passed.');
    await guests(ctx);console.log('All four offline projects and HTML downloads passed.');
    await singleCase(ctx);console.log('Extracting and reopening a held-out case preserves its role.');
    await largeRun(ctx);console.log('Full 70-combination raw export can reopen after two timing sweeps.');
    await privacyAndSizing(ctx);console.log('Imported data, cross-tab drafts and 80 dialog layouts passed.');
    assert.deepEqual(issues,[]);
    await ctx.close();
  }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
