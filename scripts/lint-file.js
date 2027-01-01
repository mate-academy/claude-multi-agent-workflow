// PostToolUse hook: runs the project's own ESLint, with --fix, on the file Claude
// just edited. Remaining errors go back to Claude through stderr and exit code 2.
// Does nothing when the file is outside the project or the project has no ESLint.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const LINTABLE = /\.(js|cjs|mjs|jsx|ts|cts|mts|tsx)$/;
const CONFIGS = ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'].map((ext) => `eslint.config.${ext}`);

function isInside(dir, root) {
  const rel = path.relative(root, dir);
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

// Walks up from `dir` to `root` and returns the first folder that passes `test`.
function findUp(dir, root, test) {
  while (isInside(dir, root)) {
    if (test(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const filePath = input.tool_input && input.tool_input.file_path;
if (!filePath) process.exit(0);

const file = path.resolve(input.cwd || root, filePath);
if (!LINTABLE.test(file) || !fs.existsSync(file)) process.exit(0);

const configDir = findUp(path.dirname(file), root, (dir) =>
  CONFIGS.some((name) => fs.existsSync(path.join(dir, name)))
);
if (!configDir) process.exit(0);

const bin = path.join('node_modules', 'eslint', 'bin', 'eslint.js');
const eslintDir = findUp(configDir, root, (dir) => fs.existsSync(path.join(dir, bin)));
if (!eslintDir) process.exit(0);

const result = spawnSync(
  process.execPath,
  [path.join(eslintDir, bin), '--fix', '--quiet', '--no-warn-ignored', file],
  { cwd: configDir, encoding: 'utf8', timeout: 25000 }
);

if (result.status === 1) {
  console.error(`ESLint found errors in ${file}:\n${result.stdout}`);
  process.exit(2);
}
if (result.status !== 0) {
  // ESLint itself failed. Show it to the user without sending Claude after it.
  console.error(`ESLint could not run: ${result.stderr || result.error || 'unknown error'}`);
  process.exit(1);
}
