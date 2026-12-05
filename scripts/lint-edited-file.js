#!/usr/bin/env node
// PostToolUse hook: after Claude edits or writes a JavaScript file inside an
// API folder, run ESLint on that one file and report problems back to Claude.
// Does nothing if the file is not JavaScript or ESLint is not installed.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let event;
  try { event = JSON.parse(input); } catch { process.exit(0); }

  const file = event && event.tool_input && event.tool_input.file_path;
  if (!file || !file.endsWith('.js') || !fs.existsSync(file)) process.exit(0);

  // Find the folder that holds the ESLint config (the API folder).
  let dir = path.dirname(path.resolve(file));
  while (!fs.existsSync(path.join(dir, 'eslint.config.js'))) {
    const parent = path.dirname(dir);
    if (parent === dir) process.exit(0);
    dir = parent;
  }

  // Use the project's own ESLint; skip quietly if dependencies are not installed.
  const bin = path.join(dir, 'node_modules', '.bin', process.platform === 'win32' ? 'eslint.cmd' : 'eslint');
  if (!fs.existsSync(bin)) process.exit(0);

  const result = spawnSync(bin, [file], { cwd: dir, encoding: 'utf8' });
  if (result.error || result.status === null) process.exit(0);
  // ESLint exits 1 when it found lint problems (2 means a config or crash error).
  if (result.status === 1) {
    // Exit code 2 feeds stderr back to Claude so it can fix the problem.
    process.stderr.write(`ESLint found problems in ${file}:\n${result.stdout}${result.stderr}`);
    process.exit(2);
  }
});
