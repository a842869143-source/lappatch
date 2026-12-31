// node verify.cjs [--browser]  ·  Run locally from any working directory.
'use strict';
const {spawnSync}=require('node:child_process');
const {readdirSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');

function run(...args){
  console.log('\n> node '+args.join(' '));
  const child=spawnSync(process.execPath,args,{cwd:__dirname,stdio:'inherit',windowsHide:true});
  if(child.error)throw child.error;
  if(child.status!==0)process.exit(child.status||1);
}
const args=process.argv.slice(2);
if(args.length>1||args.some(arg=>arg!=='--browser')){
  console.error('Usage: node verify.cjs [--browser]');process.exit(2);
}
run('--test','--test-isolation=none');
run('docs/coast-plot.cjs','--check');
run('build.cjs');
const content=file=>readFileSync(join(__dirname,'dist',file));
run('examples/farm/check.cjs');
run('examples/beacon/check.cjs');
run('examples/noodle/check.cjs');
const names=['Playtest.html','LapPatch.html','LapPatch.zip','xqc-playtest.zip','Frost.zip','Beacon.zip','Noodle.zip'];
const expected=names.map(name=>createHash('sha256').update(content(name)).digest('hex')+'  '+name);
assert.equal(content('SHA256SUMS.txt').toString(),expected.join('\n')+'\n','Release checksums');
if(args.includes('--browser')){
  try{require.resolve('playwright')}
  catch{
    console.error('Browser checks need Playwright and Chrome. See CONTRIBUTING.md.');process.exit(2);
  }
  for(const file of readdirSync(join(__dirname,'tests')).filter(n=>n.endsWith('.browser.cjs')).sort()){
    run('tests/'+file);
  }
}
console.log('\nVerified '+names.join(', ')+(args.length?' and browser flows.':'. Browser checks are opt-in with --browser.'));
