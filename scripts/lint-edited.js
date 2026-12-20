// PostToolUse hook: lint the JavaScript file Claude just edited.
// Exit code 2 sends the lint output back to Claude so it can fix it.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = input.tool_input && input.tool_input.file_path;
if (!file || !/\.(js|cjs|mjs)$/.test(file)) process.exit(0);

// The project is the closest folder above the file with an ESLint config.
let dir = path.dirname(path.resolve(file));
while (!['js', 'cjs', 'mjs'].some((ext) => fs.existsSync(path.join(dir, 'eslint.config.' + ext)))) {
  if (path.dirname(dir) === dir) process.exit(0);
  dir = path.dirname(dir);
}

// Use the project's own ESLint. Without installed dependencies there is nothing to run.
let eslint;
try {
  eslint = path.join(path.dirname(require.resolve('eslint/package.json', { paths: [dir] })), 'bin', 'eslint.js');
} catch {
  process.exit(0);
}

const result = spawnSync(process.execPath, [eslint, path.resolve(file)], { cwd: dir, encoding: 'utf8' });
if (result.status !== 0) {
  process.stderr.write('ESLint failed:\n' + result.stdout + result.stderr);
  process.exit(2);
}
