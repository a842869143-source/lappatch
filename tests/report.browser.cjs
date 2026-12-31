// The offline viewer must support both Node-generated and browser-generated reports.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const dir=path.resolve(__dirname,'../skills/xqc-playtest/scripts');
const R=require('../skills/xqc-playtest/scripts/replay.js');
const Report=require('../skills/xqc-playtest/scripts/report.js');
const duel=require('../skills/xqc-playtest/assets/games/duel.js');
const jump=require('../skills/xqc-playtest/assets/games/jump.js');
const farm=require('../docs/showcase/harvest.json');
const run=g=>R.simulate(g,R.plan(g.suite,{search:true}));
const concerns=[];
async function page(browser,html,width=1366){
  const p=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height:890},reducedMotion:'reduce'});
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>concerns.push(e.stack||e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))concerns.push('Unexpected network request')});
  p.on('console',m=>{if(m.type()==='error')concerns.push(m.text())});
  if(html){
    await p.setContent(html);
    await p.waitForSelector('#point');
  }
  return p;
}

async function layout(p){
  const problems=await p.evaluate(()=>{
    const nodes=[document.documentElement,...document.querySelectorAll(
      'header,.top,.controls,.menu,.plot,.inspect,.graph,.board,table,#events,#stepBar,#move,#mobile,#legend,#filters,#stats,.rule')];
    return nodes.filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2)
      .map(n=>n.className||n.id||n.tagName);
  });
  assert.deepEqual(problems,[]);
}
async function extract(p){
  await p.click('#reproduce');
  const at=await p.inputValue('#jump');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.inputValue('#jump'),at);
  const brief=await p.inputValue('#caseBrief');
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#caseDownload')]);
  assert.equal(d.suggestedFilename(),'case.json');
  const single=R.validate(JSON.parse(require('node:fs').readFileSync(await d.path(),'utf8')));
  assert.equal(single.cases.length,1);
  assert.deepEqual(single.grid,{});
  await p.keyboard.press('Escape');
  assert.equal(await p.isVisible('#caseDialog'),false);
  return {single,brief};
}
async function desktop(browser){
  const p=await page(browser,Report.html(run(jump)));
  assert.equal(await p.textContent('#name'),'headroom');
  assert.match(await p.textContent('#status'),/Lost/);
  assert.equal(await p.inputValue('#jump'),'136');
  const {single,brief}=await extract(p);
  assert.match(brief,/ceiling . headroom . Lost/);
  assert.match(brief,/Frame 136/);
  assert.deepEqual(single.cases[0],jump.suite.cases[2]);
  assert.equal(R.run(jump,single).summary.lost,2);
  await p.click('#first');
  assert.equal(await p.inputValue('#jump'),'40');
  assert.match(await p.innerText('#events'),/jump/);
  await p.selectOption('#measure','height');
  assert.match(await p.textContent('#range'),/–/);
  await p.click('#nextInput');assert.equal(await p.inputValue('#jump'),'114');
  await p.click('#prevInput');assert.equal(await p.inputValue('#jump'),'40');
  await p.keyboard.press('ArrowRight');assert.equal(await p.inputValue('#scrub'),'41');
  await p.keyboard.press('d');assert.equal(await p.inputValue('#scrub'),'114');
  await p.keyboard.press('a');assert.equal(await p.inputValue('#scrub'),'40');
  await p.click('#atRule');
  assert.equal(await p.inputValue('#jump'),'136');
  assert.equal(await p.inputValue('#measure'),'bumped');
  await p.click('#delta');assert.equal(await p.locator('#values tr:not(.diff)').count(),0);
  await p.click('#best');
  assert.equal(await p.textContent('#name'),'headroom');
  assert.equal(await p.inputValue('#jump'),'136');
  assert.match(await p.textContent('#score'),/4\/6→6\/6/);
  const winner=(await extract(p)).single;
  assert.deepEqual(winner.trial,{grace:6,lift:12});
  assert.equal(R.run(jump,winner).summary.after,2);
  assert.match(await p.textContent('#status'),/Passed/);
  await p.selectOption('#point','1');
  await p.click('[data-tone=l]');
  assert.equal(await p.locator('.rule').count(),3);
  await p.keyboard.press('ArrowDown');assert.equal(await p.textContent('#name'),'deliver');
  await p.selectOption('#role','verify');
  assert.equal(await p.locator('.rule').count(),1);
  assert.match(await p.textContent('#case'),/Verify/);
  const verify=(await extract(p)).single;
  assert.deepEqual(verify.cases[0],jump.suite.cases[3]);
  assert.throws(()=>R.plan(verify,{search:true}),/at least one tuning case/);
  await p.click('#lang');
  assert.match(await p.textContent('#case'),/验证/);
  await p.keyboard.press('/');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'query');
  await p.fill('#query','nothing-here');
  assert.equal(await p.isVisible('#inspect'),false);
  await p.click('#empty button');
  assert.equal(await p.locator('.rule').count(),6);
  await p.fill('#query','ceiling bumped');
  assert.equal(await p.locator('.rule').count(),1);
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#query'),'');
  await p.fill('#jump','-10');await p.keyboard.press('Enter');
  assert.equal(await p.inputValue('#jump'),'1');
  await p.fill('#jump','20000');await p.keyboard.press('Enter');
  assert.equal(await p.inputValue('#jump'),'180');
  await p.close();
}

async function browserExport(browser){
  const writer=await page(browser);
  for(const script of ['replay.js','report.js'])await writer.addScriptTag({path:path.join(dir,script)});
  const old=R.simulate(duel,R.plan(duel.suite));
  const modified={...duel,observe:s=>({...duel.observe(s),spentTurn:true})};
  const now=R.simulate(modified,R.plan(duel.suite));
  const html=await writer.evaluate(({now,old})=>PlaytestReport.html(now,{frozen:old,lang:'zh',index:0}),{now,old});
  await writer.close();
  const p=await page(browser,html,390);
  assert.match(await p.innerText('#base'),/旧版基准/);
  assert.equal(await p.inputValue('#point'),'0');
  assert.match(await p.innerText('#status'),/退步/);
  assert.equal(await p.textContent('#name'),'chain');
  const {single,brief}=await extract(p);
  assert.match(brief,/原来的两个版本/);
  assert.deepEqual(single.base,single.trial);
  const frozen=R.simulate(duel,R.plan(single));
  assert.equal(R.run(modified,single,{},frozen).summary.lost,1);
  await p.tap('#mobile');await p.tap('[data-tone=l]');
  assert.equal(await p.locator('.rule').count(),1);
  await p.tap('.rule');
  assert.equal(await p.getAttribute('#mobile','aria-expanded'),'false');
  await p.tap('#back');assert.equal(await p.inputValue('#jump'),'1');
  await p.tap('#forward');assert.equal(await p.inputValue('#jump'),'2');
  await p.tap('#lang');assert.match(await p.innerText('#base'),/Frozen base/);
  await layout(p);
  await p.close();
}
async function gridFocus(browser){
  const data=run(jump);
  const index=R.review(data.plan,data).selected;
  assert(index>=2);
  const p=await page(browser,Report.html(data,{index}));
  assert.equal(await p.inputValue('#point'),String(index));
  assert.match(await p.textContent('#score'),/4\/6→6\/6/);
  assert.match(await p.textContent('#status'),/Gained/);
  assert.equal(await p.isVisible('#firstLoss'),false);
  await p.click('#lang');
  assert.equal(await p.inputValue('#point'),String(index));
  await p.click('#back');
  await p.selectOption('#point','1');
  assert.match(await p.textContent('#status'),/改善/);
  assert.equal(await p.textContent('#name'),'shore');
  assert.equal(await p.inputValue('#jump'),'95');
  assert.equal(await p.textContent('#firstLoss'),'跳到首个退步');
  await p.selectOption('#role','verify');
  await p.fill('#query','control');
  await p.click('[data-tone=g]');
  assert.equal(await p.isVisible('#inspect'),false);
  await p.focus('#firstLoss');await p.keyboard.press('Enter');
  assert.equal(await p.inputValue('#query'),'');
  assert.equal(await p.inputValue('#role'),'all');
  assert.equal(await p.getAttribute('[data-tone=all]','aria-pressed'),'true');
  assert.equal(await p.locator('.rule[aria-current=true] .title').textContent(),'headroom');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'name');
  assert.equal(await p.inputValue('#jump'),'136');
  assert.match(await p.textContent('#status'),/退步/);
  await p.selectOption('#role','tune');
  await p.fill('#query','ceiling');
  await p.click('[data-tone=l]');
  await p.click('#first');
  await p.selectOption('#measure','height');
  await p.click('#firstLoss');
  assert.equal(await p.inputValue('#jump'),'136');
  assert.equal(await p.inputValue('#measure'),'bumped');
  assert.equal(await p.inputValue('#query'),'ceiling');
  assert.equal(await p.inputValue('#role'),'tune');
  assert.equal(await p.getAttribute('[data-tone=l]','aria-pressed'),'true');
  await p.selectOption('#point','0');
  assert.equal(await p.isVisible('#firstLoss'),false);
  await p.close();
}
async function rejected(browser){
  const s=structuredClone(duel.suite);
  s.cases.at(-1).checks=[{id:'preserve',metric:'enemy',at:6,op:'gte',value:1}];
  const p=await page(browser,Report.html(R.simulate(duel,R.plan(s,{search:true}))));
  assert.match(await p.textContent('#best'),/rejected/);
  await p.click('#best');
  assert.equal(await p.textContent('#name'),'preserve');
  assert.match(await p.innerText('#case'),/Verify/);
  assert.match(await p.innerText('#status'),/Lost/);
  await p.close();
}
async function hostile(browser){
  const payload='</script><img src="https://example.invalid/"><script>globalThis.intrusion=1</script>';
  const long='Q'.repeat(64);
  const s={format:'lappatch-suite/1',game:long,clock:{unit:'tick',hz:120},base:{},trial:{},grid:{},
    cases:[{id:long,source:'recorded',seed:42,steps:1,events:[[1,'turn',payload],[1,'tap',{a:payload}]],
      checks:[{id:long,at:1,metric:long,op:'eq',value:payload}]}]};
  const g={id:long,reset:()=>({}),step(){},observe:()=>({[long]:payload})};
  const p=await page(browser,Report.html(R.simulate(g,R.plan(s))),320);
  assert.equal(await p.isDisabled('#scrub'),true);
  assert.equal(await p.locator('img').count(),0);
  assert.equal(await p.locator('#events code').count(),2);
  assert((await p.textContent('#events')).includes(JSON.stringify(payload)));
  const {single,brief}=await extract(p);
  assert.equal(single.cases[0].events[1][2].a,payload);
  assert(brief.includes(JSON.stringify(payload)));
  assert.equal(await p.evaluate(()=>globalThis.intrusion),undefined);
  await p.tap('#mobile');await layout(p);
  await p.tap('#lang');await layout(p);
  await p.close();
}
async function responsive(browser){
  const p=await page(browser,Report.html(farm,{lang:'zh'}));
  assert.match(await p.textContent('#score'),/37\/45→45\/45/);
  assert.equal(await p.inputValue('#scrub'),'7');
  assert.equal(await p.locator('#events code').count(),5);
  assert.equal(await p.isVisible('#firstLoss'),false);
  await p.selectOption('#point','2');
  assert.equal(await p.textContent('#name'),'expand');
  assert.equal(await p.isVisible('#firstLoss'),true);
  for(const w of [320,354,375,390,490,570,720,820,821,940,1040,1041,1250,1440]){
    await p.setViewportSize({width:w,height:850});
    for(let i=0;i<2;i++){
      await layout(p);
      await p.click('#reproduce');
      assert(await p.locator('#caseDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+2));
      await p.click('#caseClose');
      if(w<=820){
        await p.click('#mobile');await layout(p);
        if(w===320){
          await p.fill('#query','expand');
          assert.equal(await p.textContent('#firstLoss'),i?'First loss':'跳到首个退步');
          await p.tap('#firstLoss');
          assert.equal(await p.getAttribute('#mobile','aria-expanded'),'false');
          assert.equal(await p.inputValue('#query'),'');
          assert.equal(await p.inputValue('#point'),'2');
          assert.equal(await p.textContent('#name'),'too-early');
          assert.equal(await p.inputValue('#jump'),'4');
          assert.equal(await p.inputValue('#measure'),'plots');
          assert.match(await p.textContent('#status'),i?/Lost/:/退步/);
          assert(await p.locator('#ruleText').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
        }else await p.click('#mobile');
      }
      await p.click('#lang');
    }
  }
  await p.close();
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const test of [desktop,browserExport,gridFocus,rejected,hostile,responsive])await test(browser);
    assert.deepEqual(concerns,[]);
    console.log('Offline reports passed browser export, 28 layouts, single-case extraction, first loss, navigation, grid, frozen, holdout and text safety checks.');
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
