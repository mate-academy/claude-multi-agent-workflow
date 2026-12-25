// Raise the version in package.json (and package-lock.json): node bump-version.js <directory> <major|minor|patch>
const fs = require('fs');
const path = require('path');

const [dir = '.', level] = process.argv.slice(2);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function update(name, change) {
  const file = path.join(dir, name);
  const text = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(text);
  change(data);
  const indent = (text.match(/^[ \t]+/m) || ['  '])[0];
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const next = JSON.stringify(data, null, indent).replace(/\n/g, eol);
  fs.writeFileSync(file, text.endsWith('\n') ? next + eol : next);
}

const position = ['major', 'minor', 'patch'].indexOf(level);
if (position === -1) fail('usage: bump-version.js <directory> <major|minor|patch>');

const current = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
if (!/^\d+\.\d+\.\d+$/.test(current)) fail(`version "${current}" is not x.y.z`);

const parts = current.split('.').map(Number);
parts[position] += 1;
parts.fill(0, position + 1);
const next = parts.join('.');

update('package.json', (data) => (data.version = next));
if (fs.existsSync(path.join(dir, 'package-lock.json'))) {
  update('package-lock.json', (data) => {
    data.version = next;
    if (data.packages && data.packages['']) data.packages[''].version = next;
  });
}
console.log(`${current} -> ${next}`);
