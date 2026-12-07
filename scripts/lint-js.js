#!/usr/bin/env node
// code-quality plugin — PostToolUse hook.
// After Claude edits or writes a .js file, find the nearest folder above it
// that has its own ESLint install (node_modules/.bin/eslint), run
// `eslint --fix` on that one file, and exit 2 with the report if errors
// remain, so Claude sees them and fixes them. Files with no ESLint project
// above them, node_modules files and non-JS files are skipped (exit 0).

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function findEslintRoot(startDir) {
  let dir = startDir;
  for (;;) {
    const bin = path.join(dir, 'node_modules', '.bin', 'eslint');
    if (fs.existsSync(bin)) return { dir, bin };
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let raw = '';
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const filePath = input && input.tool_input && input.tool_input.file_path;
  if (!filePath || !/\.(c|m)?js$/.test(filePath)) process.exit(0);

  const absolute = path.resolve(input.cwd || process.cwd(), filePath);
  if (absolute.split(path.sep).includes('node_modules') || !fs.existsSync(absolute)) {
    process.exit(0);
  }

  const root = findEslintRoot(path.dirname(absolute));
  if (!root) process.exit(0); // no ESLint project here, nothing to enforce

  const relative = path.relative(root.dir, absolute);
  const result = spawnSync(root.bin, ['--fix', relative], { cwd: root.dir, encoding: 'utf8' });
  if (result.status === 0) process.exit(0);

  process.stderr.write(
    `[code-quality] ESLint found problems in ${relative} that --fix could not resolve:\n` +
      `${result.stdout || ''}${result.stderr || ''}`,
  );
  process.exit(2);
});
