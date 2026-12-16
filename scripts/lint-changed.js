#!/usr/bin/env node
// PostToolUse hook for the api-quality plugin.
// Reads the hook event from stdin; if Claude just wrote or edited a .js file
// inside a project that has ESLint installed, lints that one file.
// Lint problems are sent back to Claude (exit code 2 + stderr) so it fixes them;
// anything else (not JS, no ESLint, bad input) exits 0 and stays silent.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function findProjectRoot(startDir) {
  let dir = startDir;
  while (true) {
    if (fs.existsSync(path.join(dir, 'node_modules', 'eslint', 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let input = '';
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let event;
  try { event = JSON.parse(input); } catch { process.exit(0); }

  const given = event && event.tool_input && event.tool_input.file_path;
  if (!given || !/\.(c|m)?js$/.test(given)) process.exit(0);
  const filePath = path.resolve((event && event.cwd) || process.cwd(), given);
  if (!fs.existsSync(filePath)) process.exit(0);

  const root = findProjectRoot(path.dirname(filePath));
  if (!root) process.exit(0);

  const eslintBin = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const result = spawnSync(process.execPath, [eslintBin, '--max-warnings', '0', filePath], { cwd: root, encoding: 'utf8' });

  if (result.status === 1) {
    process.stderr.write(`ESLint found problems in ${path.relative(root, filePath)} — please fix them:\n${result.stdout}`);
    process.exit(2);
  }
  process.exit(0);
});
