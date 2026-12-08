// PostToolUse hook: lint the file Claude just edited with the project's own ESLint.
// Lint errors exit with code 2, which hands the output back to Claude to fix.
// Anything else (no ESLint, no config, not a JS/TS file) stays silent.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const LINTABLE = /\.[cm]?[jt]sx?$/;
const CONFIGS = [
  'eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts',
  '.eslintrc', '.eslintrc.js', '.eslintrc.cjs', '.eslintrc.json', '.eslintrc.yml', '.eslintrc.yaml',
];
const ESLINT_BIN = path.join('node_modules', 'eslint', 'bin', 'eslint.js');

function isInside(root, file) {
  const rel = path.relative(root, file);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

// Walk from `start` up to `stop` (inclusive) and return the first matching directory.
function findUp(start, stop, matches) {
  let dir = start;
  for (;;) {
    if (matches(dir)) return dir;
    const parent = path.dirname(dir);
    if (path.relative(stop, dir) === '' || parent === dir) return null;
    dir = parent;
  }
}

function main() {
  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return;
  }

  const edited = input.tool_input && input.tool_input.file_path;
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd;
  if (!edited || !root || !LINTABLE.test(edited)) return;

  const file = path.resolve(root, edited);
  if (!isInside(root, file) || !fs.existsSync(file)) return;

  const start = path.dirname(file);
  const has = (name) => (dir) => fs.existsSync(path.join(dir, name));
  const eslintDir = findUp(start, root, has(ESLINT_BIN));
  const configDir = findUp(start, root, (dir) => CONFIGS.some((name) => has(name)(dir)));
  if (!eslintDir || !configDir) return;

  const result = spawnSync(process.execPath, [path.join(eslintDir, ESLINT_BIN), file], {
    cwd: configDir,
    encoding: 'utf8',
    timeout: 45000,
  });

  // ESLint exits 1 for lint errors, 2 for its own configuration problems.
  if (result.status === 1) {
    process.stderr.write(`ESLint found errors in ${edited}:\n${result.stdout}${result.stderr}`);
    process.exitCode = 2;
  }
}

main();
