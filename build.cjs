// node build.cjs [output-directory]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { files, zip } = require('./kit.js');

function standalone(project) {
  // Keep the original multi-file project, including its external references, for re-export.
  const sources = JSON.stringify(project).replaceAll('<', '\\u003c');
  const data = '<script type="application/json" id="lap-patch-sources">' + sources + '</script>';
  const tags = new Map([['<link rel="stylesheet" href="style.css">', 'style.css']]);
  for (const name of files.filter(name => name.endsWith('.js'))) {
    tags.set('<script src="' + name + '"></script>', name);
  }
  let rest = project['index.html'];
  let html = '';
  for (const [tag, name] of tags) {
    const start = rest.indexOf(tag);
    if (start < 0) throw Error('Missing or out of order in index.html: ' + tag);
    html += rest.slice(0, start);
    rest = rest.slice(start + tag.length);
    if (name === 'style.css') {
      html += '<style>' + project[name].replace(/<(?=\/style\b)/gi, '\\3c ') + '</style>';
    } else {
      if (name === 'kit.js') html += data + '\n';
      // A literal end tag in a JS string would otherwise close the script in the HTML parser.
      html += '<script>\n' + project[name].replace(/<(?=\/?script\b|!--)/gi, '\\x3c') + '\n</script>';
    }
  }
  return html + rest;
}

// Only these first-party sources belong in a release. No working files or user runs.
const skillFiles=[
  'LICENSE',
  'package.json',
  'SKILL.md',
  'agents/openai.yaml',
  'references/games.md',
  'references/protocol.md',
  'references/panel.md',
  'references/engines.md',
  'references/rounds.md',
  'scripts/playtest.cjs',
  'scripts/replay.js',
  'scripts/panel.js',
  'scripts/report.js',
  'references/coverage.md',
  'references/report.md',
  'assets/notebook.js',
  'assets/mark.svg',
  'assets/bench.js',
  'assets/room.js',
  'assets/paint.js',
  'assets/room.css',
  'assets/starter.html',
  'assets/games/jump.js',
  'assets/games/orbit.js',
  'assets/games/duel.js',
  'assets/games/prism.js',
  'assets/native/game.py',
  'assets/native/runner.py',
  'assets/native/game.gd',
  'assets/native/runner.gd',
  'assets/native/project.godot',
  'assets/native/DashGame.cs',
  'assets/native/LapPatchRunner.cs',
  'assets/native/suite.json',
];
function workshop(skill,guests=library()) {
  const source=name=>skill['xqc-playtest/'+name];
  const embedded=Object.fromEntries(Object.entries(skill)
    .filter(([name])=>/\/(?:assets\/(?!native\/|mark\.svg).*|scripts\/(?!panel\.js).*|LICENSE|package\.json|references\/(?:protocol|coverage|report)\.md)$/.test(name))
    .map(([name,data])=>[name.slice('xqc-playtest/'.length),data]));
  const data=JSON.stringify(embedded).replaceAll('<','\\u003c');
  const sample=fs.readFileSync(path.join(__dirname,'docs','showcase','harvest.json'),'utf8').replaceAll('<','\\u003c');
  const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
    .replace(/<script>[\s\S]*?<\/script>\n/,'')
    .replace('<main id="app">',()=>'<script type="application/json" id="farm-recording">'+sample+'</script><main id="app" data-offline="1">')
    .replace('<link rel="stylesheet" href="skills/xqc-playtest/assets/room.css">',()=>'<style>'+source('assets/room.css')+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
      const js=['kit.js','gallery.js'].includes(name)?fs.readFileSync(path.join(__dirname,name),'utf8'):source(name.slice('skills/xqc-playtest/'.length));
      if(!js)throw Error('Missing script '+name);
      const assets=name==='kit.js'?'<script type="application/json" id="starter-files">'+data+'</script>\n':'';
      return assets+'<script>\n'+js.replace(/<(?=\/?script\b|!--)/gi,'\\x3c')+'\n</script>';
    });
  if(html.includes('<script src=')||html.includes('rel="stylesheet"'))throw Error('External dependency in workshop');
  const catalog=JSON.stringify(guests).replaceAll('<','\\u003c');
  return html.replace('<main id="app"',()=>'<script type="application/json" id="offline-games">'+catalog+'</script><main id="app"');
}

// Only release-owned source files may appear in the offline game shelf.
// Each game is stored once and inlined on demand, or exported as a project.
function exampleProject(name,files) {
  const read=(...where)=>fs.readFileSync(path.join(__dirname,...where),'utf8');
  const project={};
  for(const file of files){
    project[file]=read('examples',name,file).replaceAll('../../skills/xqc-playtest/scripts/','./')
      .replaceAll('../../skills/xqc-playtest/references/','./');
  }
  const fixtures=JSON.stringify(JSON.parse(project['suite.json'])).replaceAll('<','\\u003c');
  project['index.html']=project['index.html'].replace('id="fixtures"></script>',()=>'id="fixtures">'+fixtures+'</script>');
  for(const f of ['replay.js','panel.js','report.js','playtest.cjs'])project[f]=read('skills','xqc-playtest','scripts',f);
  for(const f of ['LICENSE','package.json'])project[f]=read('skills','xqc-playtest',f);
  for(const f of ['panel.md','protocol.md','engines.md','coverage.md','report.md'])project[f]=read('skills','xqc-playtest','references',f);
  return project;
}
function frostProject(){
  return exampleProject('farm',['index.html','game.js','landscape.js','farm.js','farm.css','suite.json','farm.cjs','check.cjs','README.md']);
}
function beaconProject(){
  return exampleProject('beacon',['index.html','game.js','harbor.js','beacon.js','beacon.css','suite.json','check.cjs','README.md']);
}
function noodleProject(){
  return exampleProject('noodle',['index.html','game.js','art.js','noodle.js','noodle.css','suite.json','check.cjs','README.md']);
}
function library(){
  const project = Object.fromEntries(files.map(name =>
    [name, fs.readFileSync(path.join(__dirname, name==='index.html'?'drive.html':name), 'utf8')]));
  return {
    farm:{name:'Frost.zip',files:frostProject()},
    beacon:{name:'Beacon.zip',files:beaconProject()},
    noodle:{name:'Noodle.zip',files:noodleProject()},
    race:{name:'LapPatch.zip',files:project}
  };
}

function artifacts() {
  const guests=library(),project=guests.race.files;
  const html = standalone(project);
  const archive = zip(project);
  const skill={};
  for (const file of skillFiles) {
    const name='xqc-playtest/'+file;
    skill[name]=fs.readFileSync(path.join(__dirname,'skills',name),'utf8');
  }
  const output = { 'Playtest.html':workshop(skill,guests), 'LapPatch.html':html, 'LapPatch.zip':archive };
  output['xqc-playtest.zip'] = zip(skill, Object.keys(skill));
  for(const game of [guests.farm,guests.beacon,guests.noodle])output[game.name]=zip(game.files,Object.keys(game.files));
  const crypto = require('node:crypto');
  const hashes = Object.entries(output).map(([name, bytes]) => {
    const digest = crypto.createHash('sha256').update(bytes).digest('hex');
    return digest + '  ' + name;
  });
  output['SHA256SUMS.txt'] = hashes.join('\n') + '\n';
  return output;
}

function build(outdir) {
  const files = artifacts();
  fs.mkdirSync(outdir, { recursive: true });
  for (const [name, bytes] of Object.entries(files)) {
    fs.writeFileSync(path.join(outdir, name), bytes);
  }
}

if (require.main === module) build(path.resolve(process.argv[2] || 'dist'));
module.exports = { standalone, workshop, skillFiles, frostProject, beaconProject, noodleProject, artifacts };
