// PostToolUse hook: lint the JavaScript file that was just edited or written.
// Exit 0 = nothing to report. Exit 2 = stderr is shown to Claude.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = input.tool_input && input.tool_input.file_path;
if (!file || !/\.(c|m)?js$/.test(file)) process.exit(0);

// Walk up from the edited file to the nearest project with an ESLint config.
let dir = path.dirname(path.resolve(file));
while (!['js', 'cjs', 'mjs'].some((ext) => fs.existsSync(path.join(dir, `eslint.config.${ext}`)))) {
  if (dir === path.dirname(dir)) process.exit(0);
  dir = path.dirname(dir);
}

const eslint = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!fs.existsSync(eslint)) process.exit(0);

const result = spawnSync(process.execPath, [eslint, path.resolve(file)], { cwd: dir, encoding: 'utf8' });
if (result.status !== 0) {
  process.stderr.write(`ESLint failed for ${file}\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
