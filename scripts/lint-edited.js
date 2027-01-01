// PostToolUse hook: lint the JavaScript file that was just edited, using the
// project's own ESLint. Exit code 2 sends the lint output back to Claude.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let file;
  try {
    file = JSON.parse(input).tool_input.file_path;
  } catch {
    return;
  }
  if (!file || !/\.(c|m)?js$/.test(file)) return;

  // Walk up from the file to the nearest folder that has ESLint installed.
  let dir = path.dirname(path.resolve(file));
  while (!fs.existsSync(path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js'))) {
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }

  const eslint = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const result = spawnSync(process.execPath, [eslint, path.resolve(file)], {
    cwd: dir,
    encoding: 'utf8',
  });
  // Status 1 is lint errors, 2 is a configuration or internal error. A null
  // status means ESLint could not start or was killed.
  if (result.status !== 0) {
    const reason = result.error ? result.error.message : `ESLint exit status ${result.status}`;
    process.stderr.write(`${reason}\n${result.stdout || ''}${result.stderr || ''}`);
    process.exitCode = 2;
  }
});
