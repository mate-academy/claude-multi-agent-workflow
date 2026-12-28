// PostToolUse hook: runs the project's own ESLint on the file Claude just edited.
// Exit 2 sends the lint errors back to Claude so it can fix them.
// Files that are not JavaScript, and projects without ESLint, are skipped.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function findEslint(startDir) {
  let dir = startDir;
  for (;;) {
    const bin = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
    if (fs.existsSync(bin)) return { bin, root: dir };
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let file;
try {
  file = JSON.parse(fs.readFileSync(0, 'utf8')).tool_input.file_path;
} catch {
  process.exit(0);
}
if (!file || !/\.[cm]?js$/.test(file) || !fs.existsSync(file)) process.exit(0);

const eslint = findEslint(path.dirname(path.resolve(file)));
if (!eslint) process.exit(0);

const result = spawnSync(
  process.execPath,
  [eslint.bin, '--quiet', '--no-warn-ignored', path.resolve(file)],
  { cwd: eslint.root, encoding: 'utf8' }
);

// ESLint exits 1 for lint errors, and 2 when it could not run at all.
if (result.status === 1) {
  console.error(`ESLint found errors in ${file}:\n${result.stdout}`);
  process.exit(2);
}
if (result.status !== 0) {
  console.error(`ESLint could not run: ${result.stderr || result.error}`);
  process.exit(1);
}
