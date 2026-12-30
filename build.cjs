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
function workshop(skill) {
  const source=name=>skill['xqc-playtest/'+name];
  const embedded=Object.fromEntries(Object.entries(skill)
    .filter(([name])=>!name.includes('/native/')&&!name.endsWith('/panel.js')&&!name.endsWith('.yaml')&&!name.endsWith('.md')||name.endsWith('protocol.md'))
    .map(([name,data])=>[name.slice('xqc-playtest/'.length),data]));
  const data=JSON.stringify(embedded).replaceAll('<','\\u003c');
  const sample=fs.readFileSync(path.join(__dirname,'docs','showcase','harvest.json'),'utf8').replaceAll('<','\\u003c');
  const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
    .replace(/<script>[\s\S]*?<\/script>\n/,'')
    .replace('<main id="app">',()=>'<script type="application/json" id="farm-recording">'+sample+'</script><main id="app" data-offline="1">')
    .replace('<link rel="stylesheet" href="skills/xqc-playtest/assets/room.css">',()=>'<style>'+source('assets/room.css')+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
      const js=name==='kit.js'?fs.readFileSync(path.join(__dirname,name),'utf8'):source(name.slice('skills/xqc-playtest/'.length));
      if(!js)throw Error('Missing script '+name);
      const assets=name==='kit.js'?'<script type="application/json" id="starter-files">'+data+'</script>\n':'';
      return assets+'<script>\n'+js.replace(/<(?=\/?script\b|!--)/gi,'\\x3c')+'\n</script>';
    });
  if(html.includes('<script src=')||html.includes('rel="stylesheet"'))throw Error('External dependency in workshop');
  return html;
}

// Independent example using only the same two public browser scripts. Keep the
// browser and CLI on the very same game model, even when opened on file://.
function frostProject() {
  const read=(...where)=>fs.readFileSync(path.join(__dirname,...where),'utf8');
  const project={};
  for(const file of ['index.html','game.js','landscape.js','farm.js','farm.css','suite.json','farm.cjs','check.cjs','README.md']){
    project[file]=read('examples','farm',file).replaceAll('../../skills/xqc-playtest/scripts/','./');
  }
  const fixtures=JSON.stringify(JSON.parse(project['suite.json'])).replaceAll('<','\\u003c');
  project['index.html']=project['index.html'].replace('id="fixtures"></script>',()=>'id="fixtures">'+fixtures+'</script>');
  for(const f of ['replay.js','panel.js','playtest.cjs'])project[f]=read('skills','xqc-playtest','scripts',f);
  for(const f of ['LICENSE','package.json'])project[f]=read('skills','xqc-playtest',f);
  for(const f of ['panel.md','protocol.md','engines.md'])project[f]=read('skills','xqc-playtest','references',f);
  return project;
}

function artifacts() {
  const project = Object.fromEntries(files.map(name =>
    [name, fs.readFileSync(path.join(__dirname, name==='index.html'?'drive.html':name), 'utf8')]));
  const html = standalone(project);
  const archive = zip(project);
  const skill={};
  for (const file of skillFiles) {
    const name='xqc-playtest/'+file;
    skill[name]=fs.readFileSync(path.join(__dirname,'skills',name),'utf8');
  }
  const output = { 'Playtest.html':workshop(skill), 'LapPatch.html':html, 'LapPatch.zip':archive };
  output['xqc-playtest.zip'] = zip(skill, Object.keys(skill));
  const farm=frostProject();
  output['Frost.zip']=zip(farm,Object.keys(farm));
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
module.exports = { standalone, workshop, skillFiles, frostProject, artifacts };
