#!/usr/bin/env node
// PostToolUse hook: after Write/Edit on a .js file, run `node --check` on it.
// Reads the hook JSON from stdin. Syntax error -> message on stderr, exit 2.
const { spawnSync } = require('node:child_process');

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let filePath;
  try {
    filePath = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }

  if (typeof filePath !== 'string' || !filePath.endsWith('.js')) {
    process.exit(0);
  }

  const result = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || `Syntax check failed for ${filePath}\n`);
    process.exit(2);
  }
  process.exit(0);
});
