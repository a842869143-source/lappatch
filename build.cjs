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

function artifacts() {
  const project = Object.fromEntries(files.map(name =>
    [name, fs.readFileSync(path.join(__dirname, name), 'utf8')]));
  const html = standalone(project);
  const archive = zip(project);
  const output = { 'LapPatch.html': html, 'LapPatch.zip': archive };
  const skill = {'xqc-playtest/LICENSE': project.LICENSE};
  for (const file of ['SKILL.md', 'agents/openai.yaml', 'references/rounds.md']) {
    const name = 'xqc-playtest/' + file;
    skill[name] = fs.readFileSync(path.join(__dirname, 'skills', name), 'utf8');
  }
  output['xqc-playtest.zip'] = zip(skill, Object.keys(skill));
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
module.exports = { standalone, artifacts };
