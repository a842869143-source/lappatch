// Optional browser checks. Run node build.cjs, then node tests/workbench.browser.cjs.
// Requires Playwright and local Chrome in the developer environment only.
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const Lap = require('../physics.js');

async function check(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = pathToFileURL(resolve(__dirname, '../dist/LapPatch.html')).href + '?lang=zh';
  await page.goto(url);
  await page.waitForSelector('#rows button');
  await page.evaluate(() => document.fonts.ready);

  const early = Lap.demo.map((key, i) => key === Lap.demo[i + 12] ? key : 0);
  const inputs = { demo: Lap.demo, early };
  const settings = [475,100,83,65].map(coast => ({ ...Lap.stock, coast }));
  for (const [name, keys] of Object.entries(inputs)) {
    await page.selectOption('#sample', name);
    for (const [index, gate] of Lap.gates.entries()) {
      await page.locator('#pins button').nth(index).click();
      for (const [j, setup] of settings.entries()) {
        await page.locator('#rows button').nth(j).click();
        const run = Lap.simulate(keys, setup);
        const result = await page.evaluate(() => {
          const panel = document.getElementById('decision');
          return {
            frame: Number(document.getElementById('seek').value),
            visible: !panel.hidden,
            hit: !panel.classList.contains('miss'),
            position: parseFloat(panel.style.getPropertyValue('--car')),
            label: document.getElementById('verdict').textContent
          };
        });
        assert.equal(result.frame, gate.frame);
        assert.equal(result.visible, true);
        assert.equal(result.hit, run.hits[index]);
        assert.ok(Math.abs(result.position - (run.path[gate.frame].x + 1) * 50) < 1e-5);
        assert.ok(result.label.includes((run.offsets[index] * 100).toFixed(2) + '%'));
      }
    }
  }
  await page.locator('#pins button').first().click();
  assert.match(await page.textContent('#meter'), /0\.31%/);
  await page.keyboard.press(',');
  assert.equal(await page.inputValue('#seek'), '115');
  assert.equal(await page.isVisible('#decision'), false);
  await page.keyboard.press('.');
  assert.equal(await page.inputValue('#seek'), '116');
  await page.keyboard.press('f');
  assert.equal(await page.getAttribute('#focus', 'aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.getAttribute('#focus', 'aria-pressed'), 'false');

  // A fragment-only navigation must update the setup without losing the draft.
  await page.click('[data-tab="1"]');
  await page.fill('#note', 'Local draft');
  await page.goto(url + '#r=' + Lap.pack(Lap.demo) + '&p=165-100-220');
  await page.waitForSelector('#rows button');
  assert.equal(await page.inputValue('#sample'), 'demo');
  assert.equal(await page.inputValue('#coast'), '100');
  assert.equal(await page.inputValue('#note'), 'Local draft');

  const sizes = [[1366,768],[1280,720],[1024,768],[844,390],[390,844],[320,568]];
  for (let language = 0; language < 2; language++) {
    if (language) await page.click('#lang');
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      const layout = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        player: document.getElementById('play').getBoundingClientRect().bottom,
        results: document.getElementById('meter').getBoundingClientRect().bottom
      }));
      assert.ok(layout.width <= width, 'Horizontal overflow at ' + width);
      assert.ok(layout.player <= height, 'Play button below viewport at ' + width);
      if (width >= 950) assert.ok(layout.results <= height, 'Results below viewport at ' + width);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Passed 24 gate comparisons, frame controls, shared replay and bilingual layout checks.');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const page = await browser.newPage({offline:true, reducedMotion:'reduce', viewport:{width:1366,height:768}});
    page.setDefaultTimeout(6000);
    await check(page);
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
