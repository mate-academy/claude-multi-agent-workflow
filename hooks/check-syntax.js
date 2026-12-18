#!/usr/bin/env node
// PostToolUse hook: after Edit or Write, syntax-check any edited JavaScript file.
// Reads the hook payload from stdin. Exit 2 feeds the error back to Claude;
// exit 0 lets the edit stand. Non-JS files and unreadable payloads are ignored.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const JS_EXTENSIONS = new Set(['.js', '.cjs', '.mjs']);

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const filePath = payload && payload.tool_input && payload.tool_input.file_path;
  if (!filePath || !JS_EXTENSIONS.has(path.extname(filePath))) process.exit(0);
  if (!fs.existsSync(filePath)) process.exit(0);

  // `node --check` parses the file without running it.
  const result = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(
      `Syntax error in ${filePath}; fix it before continuing:\n${result.stderr || result.stdout}`
    );
    process.exit(2);
  }
  process.exit(0);
});
