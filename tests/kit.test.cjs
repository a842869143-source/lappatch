'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const unpack = require('./zip-reader.cjs');
const { zip, files } = require('../kit.js');
const { standalone, artifacts, skillFiles } = require('../build.cjs');
const lap = require('../physics.js');

const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');
const project = {
  'index.html': read('drive.html'), 'style.css': 'body { color: green; }',
  'physics.js': read('physics.js'), 'pit.js': read('pit.js'), 'lapset.js':'', 'tuning.js':'', 'lab.js':'', 'retest.js':'', 'coast.js': '', 'broadcast.js': '', 'coast-map.js':'', 'garage.js': read('garage.js'),
  'kit.js': read('kit.js'), 'app.js': 'globalThis.marker = "</ScRiPt>$&";',
  'LICENSE': '123456789', 'check.cjs': '// 回放', 'GOAL.md': '原目标 </script>'
};

function browser(protocol, embedded) {
  let data;
  const document = {
    getElementById: id => id === 'lap-patch-sources' && embedded && { textContent: embedded },
    body: { appendChild() {} },
    createElement: () => ({
      click() { assert.equal(this.download, 'LapPatch.zip'); },
      remove() {}
    })
  };
  return vm.createContext({
    document, location: { protocol }, Blob, TextEncoder, setTimeout() {},
    URL: { createObjectURL(blob) { data = blob; return 'blob:project'; } },
    output: async () => unpack(await data.arrayBuffer()),
    fetch: async name => {
      assert.equal(protocol, 'https:');
      return { ok: name in project, text: async () => project[name] };
    }
  });
}

function selection() {
  return {
    params: { turn: 154, coast: 90, reverse: 198 },
    keys: Array.from({ length: 480 }, (_, i) => i % 3 - 1),
    brief: '测试\n~~~\n</script><img src="external">\n~~~~\n', lang: 'zh'
  };
}

test('stored ZIP is deterministic and preserves every source file', () => {
  assert.deepEqual(unpack(zip(project)), project);
  assert.deepEqual(zip(project), zip(project));
});

test('release archives include only their declared sources with repeatable checksums',()=>{
  const release=artifacts();
  assert.deepEqual(Object.keys(release),['Playtest.html','LapPatch.html','LapPatch.zip','xqc-playtest.zip','Frost.zip','Beacon.zip','Noodle.zip','SHA256SUMS.txt']);
  assert.deepEqual(release,artifacts());
  const source=Object.fromEntries(files.map(f=>[f,read(f==='index.html'?'drive.html':f)]));
  assert.deepEqual(unpack(release['LapPatch.zip']),source);
  const noodle=unpack(release['Noodle.zip']);
  assert.deepEqual(noodle,require('../build.cjs').noodleProject());
  assert.equal(JSON.parse(noodle['suite.json']).cases.length,42);
  const beacon=unpack(release['Beacon.zip']);
  assert.deepEqual(beacon,require('../build.cjs').beaconProject());
  const embedded=JSON.parse(release['Playtest.html'].match(/id="offline-games">([\s\S]+?)<\/script>/)[1]);
  assert.deepEqual(Object.keys(embedded),['farm','beacon','noodle','race']);
  for(const {name,files} of Object.values(embedded))assert.deepEqual(zip(files,Object.keys(files)),release[name],name);
  for(const file of ['index.html','check.cjs','README.md'])assert(!beacon[file].includes('../../skills/'));
  assert.deepEqual(JSON.parse(beacon['index.html'].match(/id="fixtures">([\s\S]+?)<\/script>/)[1]),JSON.parse(beacon['suite.json']));
  const farm=unpack(release['Frost.zip']);
  assert.deepEqual(farm,require('../build.cjs').frostProject());
  assert.equal(farm['game.js'],read('examples/farm/game.js'));
  for(const file of ['index.html','check.cjs','README.md'])assert(!farm[file].includes('../../skills/'));
  assert.deepEqual(JSON.parse(farm['index.html'].match(/id="fixtures">([\s\S]+?)<\/script>/)[1]),JSON.parse(farm['suite.json']));
  const skill=unpack(release['xqc-playtest.zip']);
  assert.equal(farm['panel.js'],skill['xqc-playtest/scripts/panel.js']);
  assert.equal(farm['replay.js'],skill['xqc-playtest/scripts/replay.js']);
  assert.deepEqual(Object.keys(skill),skillFiles.map(f=>'xqc-playtest/'+f));
  assert.ok(skillFiles.includes('scripts/playtest.cjs')&&skillFiles.includes('assets/native/runner.gd'));
  assert.ok(!release['Playtest.html'].includes('<script src='));
  assert.ok(release['Playtest.html'].includes('id="starter-files"'));
  for(const [name,data] of Object.entries(skill)){
    assert.equal(data,read(name.endsWith('/LICENSE')?'LICENSE':'skills/'+name));
  }
  const html=release['LapPatch.html'];
  assert.deepEqual(JSON.parse(html.match(/id="lap-patch-sources">([\s\S]+?)<\/script>/)[1]),source);
  for(const row of release['SHA256SUMS.txt'].trimEnd().split('\n')){
    const [hash,name]=row.split('  ');
    assert.equal(hash,require('node:crypto').createHash('sha256').update(release[name]).digest('hex'));
  }
});

test('standalone opens offline, exports the original sources and replays a custom garage', async () => {
  const html = standalone(project);
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"/);
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
  const ctx = browser('file:', scripts.find(m => m[1].includes('lap-patch-sources'))[2]);
  for (const [, attributes, source] of scripts) if (!attributes) vm.runInContext(source, ctx);
  assert.equal(ctx.marker, '</ScRiPt>$&');
  const input = selection();
  await ctx.Kit.download(input);
  const saved = await ctx.output();
  assert.deepEqual({ ...project, 'garage.js': saved['garage.js'], 'GOAL.md': saved['GOAL.md'] }, saved);
  assert.ok(saved['GOAL.md'].includes('用户输入'));
  assert.ok(saved['GOAL.md'].includes('~~~~~text\n' + input.brief + '\n~~~~~'));
  const reopened = vm.createContext({});
  vm.runInContext(saved['physics.js'], reopened);
  vm.runInContext(saved['garage.js'], reopened);
  assert.equal(reopened.Garage.lang, input.lang);
  assert.deepEqual({ ...reopened.Garage.params }, input.params);
  assert.deepEqual([...reopened.Lap.unpack(reopened.Garage.run)], input.keys);
});

test('hosted download snapshots edits before fetching the files', async () => {
  const ctx = browser('https:');
  ctx.Lap = lap;
  vm.runInContext(project['kit.js'], ctx);
  const input = { ...selection(), lang: 'en' };
  const pending = ctx.Kit.download(input);
  input.keys.fill(0);
  input.params.coast = 475;
  await pending;
  const saved = await ctx.output();
  vm.runInContext(saved['garage.js'], ctx);
  assert.equal(ctx.Garage.run, lap.pack(selection().keys));
  assert.equal(ctx.Garage.params.coast, 90);
  assert.equal(ctx.Garage.lang, 'en');
  assert.match(saved['GOAL.md'], /User input/);
  ctx.fetch = async () => ({ ok: false });
  await assert.rejects(ctx.Kit.download(input), /Could not load/);
});

test('export preserves raw and adjusted inputs, camera state and a frozen setup', async () => {
  const ctx=browser('https:');
  ctx.Lap=lap;
  ctx.Pit=require('../pit.js');
  vm.runInContext(project['kit.js'],ctx);
  const params={...lap.stock,coast:69};
  const take={base:lap.pack(lap.demo),cut:12,frame:116,vs:'C',night:true};
  const keys=ctx.Pit.release(lap.demo,take.cut);
  const data={...selection(),params,take,keys};
  const pending=ctx.Kit.download(data);
  data.take.frame=480;
  data.keys.fill(0);
  data.params.coast=650;
  await pending;
  const saved=await ctx.output();
  vm.runInContext(saved['garage.js'],ctx);
  const restored=ctx.Pit.decode('',ctx.Garage);
  assert.deepEqual(restored,{base:lap.demo,params:{...lap.stock,coast:69},cut:12,frame:116,vs:'C',night:true});
  assert.equal(ctx.Garage.run,lap.pack(ctx.Pit.early));
  assert.doesNotMatch(saved['garage.js'],/external/);
  await assert.rejects(ctx.Kit.download(data),/Invalid replay/);
});

test('raw file pages and invalid edits fail explicitly', async () => {
  const ctx = browser('file:');
  ctx.Lap = lap;
  vm.runInContext(project['kit.js'], ctx);
  await assert.rejects(ctx.Kit.download(selection()), /LapPatch.html/);
  for (const bad of [{ params: {} }, { keys: Array(480) }, { keys: [1] }, { lang: 'unknown' }]) {
    await assert.rejects(ctx.Kit.download({ ...selection(), ...bad }), /Invalid project/);
  }
});
