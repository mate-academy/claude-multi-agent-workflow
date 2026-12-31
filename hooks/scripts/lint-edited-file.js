// PostToolUse hook: lints the JavaScript file Claude just edited, using the
// project's own ESLint and config. It only reports and never changes files.
//
// Exit codes: 0 = clean or nothing to lint, 2 = lint errors (stderr goes back
// to Claude so it can fix them), 1 = ESLint itself failed (does not block).

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CONFIGS = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs'];

// Walk up from startDir to the nearest folder that contains one of the names.
function findUp(startDir, names) {
  let dir = startDir;
  for (;;) {
    const name = names.find((n) => fs.existsSync(path.join(dir, n)));
    if (name) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let file;
try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  file = input.tool_input && input.tool_input.file_path;
} catch {
  process.exit(0);
}

if (!file || !/\.(js|cjs|mjs)$/.test(file) || !fs.existsSync(file)) process.exit(0);

// Skip quietly when the project has no ESLint config or has not installed it.
const root = findUp(path.dirname(path.resolve(file)), CONFIGS);
if (!root) process.exit(0);
const eslintBin = path.join('node_modules', 'eslint', 'bin', 'eslint.js');
const eslintRoot = findUp(root, [eslintBin]);
if (!eslintRoot) process.exit(0);

const result = spawnSync(
  process.execPath,
  [path.join(eslintRoot, eslintBin), '--quiet', '--no-warn-ignored', path.resolve(file)],
  { cwd: root, encoding: 'utf8' }
);

if (result.status === 0) process.exit(0);
if (result.status === 1) {
  console.error(`ESLint found errors in ${file}:\n${result.stdout}`);
  process.exit(2);
}
console.error(`ESLint could not run: ${result.stderr || result.error}`);
process.exit(1);
