const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const event = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = event.tool_input?.file_path;
if (typeof file !== 'string' || !file.endsWith('.test.js')) process.exit(0);

const root = fs.realpathSync(event.cwd || process.cwd());
const target = fs.realpathSync(path.resolve(root, file));
const relative = path.relative(root, target);
if (relative.startsWith('..' + path.sep) || path.isAbsolute(relative) ||
    !relative.split(path.sep).includes('tests') || !fs.statSync(target).isFile()) {
  process.exit(0);
}

// Parse the edited test without executing the test suite or a shell.
const result = spawnSync(process.execPath, ['--check', target], {
  encoding: 'utf8', timeout: 5000
});
if (result.status !== 0) {
  console.error(result.stderr || result.error?.message || 'Syntax check failed');
  process.exit(2);
}
