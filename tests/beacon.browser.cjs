// Run against the actual static source and the exact in-memory release files.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const G = require('../examples/beacon/game.js');
const R = require('../skills/xqc-playtest/scripts/replay.js');
const demo = require('../examples/beacon/suite.json');
const packed = require('../build.cjs').beaconProject();
const source = {};
for (const file of ['index.html','game.js','beacon.js','beacon.css','harbor.js','suite.json']) {
  source['examples/beacon/'+file] = fs.readFileSync(path.join(__dirname,'../examples/beacon',file));
}
for (const file of ['replay.js','report.js','panel.js']) {
  source['skills/xqc-playtest/scripts/'+file] = fs.readFileSync(path.join(__dirname,'../skills/xqc-playtest/scripts',file));
}
const types = {js:'text/javascript', css:'text/css', html:'text/html', json:'application/json'};
const issues = [];

async function download(page, action) {
  const start = page.waitForEvent('download');
  await page.click('[data-action="'+action+'"]');
  const file = await start, chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function create(browser, release) {
  const p = await browser.newPage({hasTouch:true, viewport:{width:1360,height:940},
    locale:'en-US', reducedMotion:'reduce', acceptDownloads:true});
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => issues.push(e.stack || e.message));
  p.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
  await p.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = url.pathname.slice(1);
    const files = release ? packed : source;
    if (url.host !== 'beacon.invalid' || !Object.hasOwn(files, file) || (release && file === 'suite.json')) {
      issues.push('Unexpected request '+url.href);
      return route.abort();
    }
    let body = files[file];
    if (release && file === 'index.html' && !url.search) {
      body = body.replace('<head>', '<head><meta name="lp-lang" content="zh"><meta name="lp-challenge" content="ice">');
    }
    return route.fulfill({contentType:types[file.split('.').at(-1)]+';charset=utf-8', body});
  });
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
  await p.goto('https://beacon.invalid/'+(release ? 'index.html' : 'examples/beacon/index.html?lang=zh'));
  await p.waitForSelector('#panel .score');
  assert.equal(await p.innerText('#title'), '灯港守夜');
  assert.equal(await p.innerText('#panel .score'), '8/19 → 19/19');
  return p;
}

async function checkLayout(p) {
  for (const width of [320, 390, 768, 980, 1024, 1161, 1360]) {
    await p.setViewportSize({width,height:900});
    const bad = await p.evaluate(() => {
      const errors = [];
      if (document.documentElement.scrollWidth > innerWidth) errors.push('page overflow');
      for (const b of document.querySelectorAll('article button,header a')) {
        const r = b.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < 0 || r.right > innerWidth + 1 || b.scrollWidth > b.clientWidth + 2) errors.push(b.id);
      }
      for (const b of document.querySelectorAll('#piers button')) {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
        if (!b.contains(hit) || r.width < 40 || r.height < 40) errors.push('touch '+b.id);
      }
      return errors;
    });
    assert.deepEqual(bad, [], 'Layout at '+width+'px · '+bad.join(', '));
  }
}

// Each sample advances at most 0.26 wall-clock seconds to exercise the real
// fixed-step accumulator. 20 samples are enough for a full wave at 4×.
async function advance(p, frames=20) {
  for (let i=0; i<frames; i++) await p.clock.fastForward(260);
}

async function playHeadland(p) {
  const key = k => p.keyboard.press(k);
  assert.ok(await p.isDisabled('#start'));
  await p.click('#compare');
  assert.equal(await p.getAttribute('#scrub','max'), '544');
  assert.equal(await p.inputValue('#scrub'), '108');
  await key('End');
  assert.match(await p.innerText('#delta'), /0 → 5/);
  await p.click('#old');
  assert.equal(await p.innerText('#hp'), '灯火 0/6');
  await p.click('#trial');
  assert.equal(await p.innerText('#hp'), '灯火 5/6');
  await key('Escape');
  assert.equal(await p.innerText('#bank'), '金币 9');

  await key('w'); await key('2'); await key('q'); await key('4');
  assert.equal(await p.innerText('#bank'), '金币 0');
  await key('1');
  assert.match(await p.innerText('#news'), /金币不足/);
  assert.ok(await p.isDisabled('#sell'));
  await p.click('#speed'); await p.click('#speed');
  assert.equal(await p.innerText('#speed'), '4×');
  await key('Space'); await advance(p, 4);
  assert.ok(await p.isEnabled('#flare'));
  await key('Space');
  const paused = await p.innerText('#status');
  assert.match(paused, /已暂停/);
  assert.ok(await p.isDisabled('#flare'));
  await advance(p);
  assert.equal(await p.innerText('#status'), paused);
  await key('Space'); await advance(p);
  assert.equal(await p.innerText('#bank'), '金币 4');
  await p.click('#compare');
  assert.equal(await p.getAttribute('#scrub','max'), '182');
  await p.click('#return');
  await key('4'); await key('u');
  assert.equal(await p.innerText('#bank'), '金币 1');
  await key('Space'); await advance(p);
  await key('1');
  assert.equal(await p.innerText('#bank'), '金币 0');
  await key('Space'); await advance(p);
  assert.equal(await p.innerText('#ending'), '灯港迎来黎明');
  assert.equal(await p.innerText('#hp'), '灯火 5/6');
  await p.click('#record');
  assert.match(await p.innerText('#feedback'), /终点与现场一致/);
  assert.ok(await p.isDisabled('#record'));
  const suite = await download(p, 'suite');
  const run = suite.cases.at(-1);
  assert.equal(run.source, 'recorded');
  assert.equal(run.steps, 544);
  assert.deepEqual(run.events, demo.cases[0].events);
  assert.equal(R.trace(G, demo.trial, run).at(-1).light, 5);
  const runs = await download(p, 'runs');
  assert.deepEqual(runs, R.simulate(G, runs.plan));
  assert.equal(runs.plan.suite.cases.length, 5);
  await p.click('[data-action="discard"]');
  assert.equal(await p.locator('.case option').count(), 4);
  await p.click('#recap'); await p.click('#return'); await p.click('#again');
  assert.ok(await p.isDisabled('#start'));
}

async function verifyPreview(p) {
  assert.equal(await p.inputValue('#panel .case'), 'crossfire');
  assert.equal(await p.locator('#panel details select').nth(0).inputValue(), '10');
  assert.equal(await p.locator('#panel details select').nth(1).inputValue(), '4');
  assert.match(await p.innerText('#panel .batchResult strong'), /5\/9/);
  assert.equal(await p.locator('#panel .case option').count(), 4);
  assert.equal(await p.locator('[data-action="use"]').count(), 0);
  assert.equal(await p.inputValue('[data-knob="reload"]'), '8');
  assert.equal(await p.inputValue('[data-knob="arc"]'), '120');
  assert.match(await p.innerText('#caution'), /95/);
  assert.deepEqual(await p.locator('#timings b').allTextContents(), ['23','23','23','23','24','24','24','24','24']);
  assert.match(await p.innerText('#goal'), /8.*120/);
}

async function exercise(p) {
  const url = 'https://beacon.invalid/examples/beacon/index.html?lang=zh&challenge=';
  await p.goto(url+'unknown');
  await p.waitForSelector('#panel .score');
  assert.equal(await p.inputValue('#panel .case'), 'headland');
  assert.equal(await p.locator('#panel .batchResult strong').count(), 0);
  await p.click('#ice');
  await verifyPreview(p);
  await p.goto(url+'ice');
  await p.waitForSelector('#panel .score');
  await verifyPreview(p);
  await p.click('[data-action="extend"]');
  assert.equal(await p.locator('#panel .case option').count(), 12);
  assert.equal(await p.innerText('#panel .score'), '33/59 → 55/59');
  await p.click('[data-action="search"]');
  assert.equal(await p.inputValue('[data-knob="reload"]'), '8');
  await p.click('[data-action="use"]');
  assert.equal(await p.inputValue('[data-knob="reload"]'), '7');
  assert.equal(await p.inputValue('[data-knob="arc"]'), '160');
  assert.equal(await p.innerText('#panel .score'), '33/59 → 59/59');
  assert.match(await p.innerText('#explain'), /装填 8 步/);
  await p.click('[data-action="apply"]');
  assert.match(await p.innerText('#explain'), /装填 7 步，连锁半径 160/);
  await p.locator('#timings button').first().click();
  assert.equal(await p.inputValue('#scrub'), '427');
  assert.match(await p.innerText('#old'), /431/);
  await p.keyboard.press('End');
  assert.match(await p.innerText('#delta'), /24 → 23/);
  await p.locator('#timings button').last().click();
  assert.equal(await p.inputValue('#scrub'), '435');
  await p.keyboard.press('End');
  assert.match(await p.innerText('#delta'), /24 → 24/);
  await p.click('#return');
  assert.equal(await p.innerText('#panel .score'), '33/59 → 59/59');
  assert.match(await p.innerText('#explain'), /装填 7 步，连锁半径 160/);
  const more = await download(p, 'suite');
  const result = R.run(G, more);
  assert.equal(result.verify.after, 8);
  assert.equal(result.summary.after, 59);
  await p.selectOption('#panel .case','headland');
  await p.locator('#panel details select').nth(1).selectOption('0');
  await p.fill('#panel details input[type=text]', '95');
  await p.click('[data-action="sweep"]');
  assert.match(await p.innerText('#panel .batchResult'), /100/);
  const batch = await download(p,'batch');
  const extra = batch.cases[0];
  assert.equal(extra.seed, 95);
  assert.equal(R.trace(G, G.defaults, extra).at(-1).shots, 99);
  assert.equal(R.trace(G, batch.trial, extra).at(-1).shots, 100);
}

async function touchAndTrial(p) {
  await p.click('#language');
  await p.waitForSelector('#panel .score');
  assert.equal(await p.innerText('#title'), 'Beacon Watch');
  await verifyPreview(p);
  await p.evaluate(() => window.scrollTo(0,0));
  await checkLayout(p);
  await p.setViewportSize({width:360,height:780});
  const tap = id => p.tap('#'+id);
  await p.locator('#timings button').first().tap();
  assert.equal(await p.inputValue('#scrub'), '427');
  await tap('return');
  await tap('cannon'); await tap('pier3');
  for (const width of [320, 360, 390]) {
    await p.setViewportSize({width,height:780});
    const reachable = await p.locator('#pier3 span').evaluate(span => {
      const r = span.getBoundingClientRect();
      return [[0,0],[5,5],[-5,5],[0,-5]].every(([x,y]) =>
        span.parentNode.contains(document.elementFromPoint(r.x + r.width/2 + x, r.y + r.height/2 + y)));
    });
    assert.ok(reachable, 'A neighboring pier covers the deployed tower label at '+width+'px');
  }
  await tap('upgrade');
  assert.equal(await p.innerText('#bank'), 'Gold 1');
  await tap('sell');
  assert.equal(await p.innerText('#bank'), 'Gold 9');
  await tap('sample');
  await tap('speed'); await tap('speed'); await tap('start');
  await advance(p, 4);
  await tap('how');
  assert.ok(await p.isVisible('#guide'));
  await tap('close');
  assert.match(await p.innerText('#phase'), /Paused/);
  await tap('start'); await tap('flare');
  assert.ok(await p.isDisabled('#flare'));
  await advance(p);
  await tap('record');
  assert.match(await p.innerText('#feedback'), /matches your game/);
  const suite = await download(p, 'suite');
  assert.equal(suite.cases.at(-1).steps, 185);
  assert.deepEqual(suite.cases.at(-1).events.slice(0,3), [[1,'cannon',3],[2,'upgrade',3],[3,'sell',3]]);
  assert.equal(suite.cases.at(-1).events.at(-1)[1], 'flare');
  await p.selectOption('[data-knob="reload"]','10');
  await tap('pier4');
  assert.match(await p.innerText('#news'), /8 ticks/);
  await p.tap('[data-action="apply"]');
  await tap('sample'); await tap('pier4');
  assert.match(await p.innerText('#news'), /10 ticks/);
  await tap('start'); await advance(p);
  await tap('pier4'); await tap('upgrade'); await tap('start'); await advance(p);
  await tap('pier1'); await tap('start'); await advance(p);
  assert.equal(await p.innerText('#ending'), 'Light extinguished');
  await tap('restart');
  assert.equal(await p.innerText('#hp'), 'Light 6/6');
  assert.equal(await p.innerText('#bank'), 'Gold 9');
}

async function main() {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const sourcePage = await create(browser, false);
    await checkLayout(sourcePage);
    await playHeadland(sourcePage);
    await exercise(sourcePage);
    await sourcePage.close();
    const releasePage = await create(browser, true);
    await verifyPreview(releasePage);
    await touchAndTrial(releasePage);
    assert.deepEqual(issues, []);
    console.log('Beacon Watch · source + release · keyboard + touch · win + loss · Freeze challenge 5/9, 55/59 -> 59/59 · base/trial + exported replay match');
  } finally {
    await browser.close();
  }
}
main().catch(e => {console.error(e); process.exitCode = 1;});
