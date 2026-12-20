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

function build(outdir) {
  const project = Object.fromEntries(files.map(name =>
    [name, fs.readFileSync(path.join(__dirname, name), 'utf8')]));
  const html = standalone(project);
  const archive = zip(project);
  fs.mkdirSync(outdir, { recursive: true });
  fs.writeFileSync(path.join(outdir, 'LapPatch.html'), html);
  fs.writeFileSync(path.join(outdir, 'LapPatch.zip'), archive);
  const skill = {'xqc-playtest/LICENSE': project.LICENSE};
  for (const file of ['SKILL.md', 'agents/openai.yaml', 'references/rounds.md']) {
    const name = 'xqc-playtest/' + file;
    skill[name] = fs.readFileSync(path.join(__dirname, 'skills', name), 'utf8');
  }
  fs.writeFileSync(path.join(outdir, 'xqc-playtest.zip'), zip(skill, Object.keys(skill)));
  const crypto = require('node:crypto');
  const hashes = ['LapPatch.html', 'LapPatch.zip', 'xqc-playtest.zip'].map(name => {
    const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(outdir, name))).digest('hex');
    return digest + '  ' + name;
  });
  fs.writeFileSync(path.join(outdir, 'SHA256SUMS.txt'), hashes.join('\n') + '\n');
}

if (require.main === module) build(path.resolve(process.argv[2] || 'dist'));
module.exports = { standalone };
