// Deterministic pre-release checks: node release-checks.js <directory>
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = path.resolve(process.argv[2] || '.');
const run = (command) => spawnSync(command, { cwd: dir, shell: true, encoding: 'utf8' });
let failed = false;

function report(level, text) {
  console.log(`${level} ${text}`);
  if (level === 'FAIL') failed = true;
}

let pkg;
try {
  pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
} catch (error) {
  console.log(`FAIL cannot read package.json in ${dir}: ${error.message}`);
  process.exit(1);
}

if (/^\d+\.\d+\.\d+$/.test(pkg.version)) report('PASS', `version ${pkg.version}`);
else report('FAIL', `version "${pkg.version}" is not x.y.z`);

for (const script of ['test', 'lint']) {
  if (!pkg.scripts || !pkg.scripts[script]) {
    report('WARN', `no "${script}" script`);
    continue;
  }
  const result = run(`npm run ${script}`);
  if (result.status === 0) report('PASS', script);
  else report('FAIL', `${script}\n${`${result.stdout}${result.stderr}`.slice(-2000)}`);
}

const status = run('git status --porcelain -- .');
if (status.status !== 0) report('WARN', 'not a git repository');
else if (status.stdout.trim()) report('WARN', `uncommitted files:\n${status.stdout.trimEnd()}`);
else report('PASS', 'no uncommitted files');

process.exit(failed ? 1 : 0);
