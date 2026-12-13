// Lints the JavaScript file Claude has just edited, with the ESLint of the
// project that owns it. Exit code 2 sends the problems back to Claude.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = input.tool_input && input.tool_input.file_path;
if (!file || !file.endsWith('.js')) process.exit(0);

// Walk up from the file to the folder that has ESLint installed.
let dir = path.dirname(path.resolve(file));
while (!fs.existsSync(path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js'))) {
  const parent = path.dirname(dir);
  if (parent === dir) process.exit(0);
  dir = parent;
}

const eslint = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
const result = spawnSync(process.execPath, [eslint, '--max-warnings=0', path.resolve(file)], {
  cwd: dir,
  encoding: 'utf8',
});

if (result.status !== 0) {
  process.stderr.write(result.stdout + result.stderr);
  process.exit(2);
}
