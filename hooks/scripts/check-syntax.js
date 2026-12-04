#!/usr/bin/env node
// PostToolUse hook: syntax-check JavaScript files that Claude just wrote or edited.
// Exit 2 with the error on stderr feeds the problem back to Claude so it can fix it.
const fs = require('fs');
const { spawnSync } = require('child_process');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let payload;
  try {
    payload = JSON.parse(input);
  } catch {
    process.exit(0);
  }
  const file = payload?.tool_input?.file_path;
  if (!file || !/\.(c|m)?js$/.test(file) || !fs.existsSync(file)) {
    process.exit(0);
  }
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`Syntax error in ${file}:\n${result.stderr}`);
    process.exit(2);
  }
});
