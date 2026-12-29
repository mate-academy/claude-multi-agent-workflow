// PostToolUse hook: lint a JavaScript file right after Claude edits it,
// using the ESLint setup of the project the file belongs to.
// Exit code 2 sends the lint errors back to Claude.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = input.tool_input && input.tool_input.file_path;
if (!file || !/\.(js|cjs|mjs)$/.test(file)) process.exit(0);

// Find the nearest folder above the file that has ESLint and a config for it.
let dir = path.dirname(path.resolve(file));
const eslintIn = (d) => path.join(d, 'node_modules', 'eslint', 'bin', 'eslint.js');
const hasConfig = (d) =>
  ['js', 'cjs', 'mjs'].some((ext) => fs.existsSync(path.join(d, `eslint.config.${ext}`)));

while (!(hasConfig(dir) && fs.existsSync(eslintIn(dir)))) {
  const parent = path.dirname(dir);
  if (parent === dir) process.exit(0); // nothing to lint with
  dir = parent;
}

const relative = path.relative(dir, path.resolve(file));
const result = spawnSync(process.execPath, [eslintIn(dir), '--max-warnings=0', relative], {
  cwd: dir,
  encoding: 'utf8',
});

if (result.status !== 0) {
  process.stderr.write(`ESLint failed for ${relative}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
