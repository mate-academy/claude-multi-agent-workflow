#!/usr/bin/env node
// PostToolUse hook (Edit|Write): run `node --check` on a modified .js file
// under course-api/. Read-only: it never modifies files and needs no
// dependencies. Exit 0 = nothing to report; exit 2 = syntax error, with the
// details on stderr so Claude sees them.
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { raw += chunk; });
process.stdin.on('end', main);

function main() {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0); // not valid hook input; nothing to check
  }

  const filePath = input && input.tool_input && input.tool_input.file_path;
  if (typeof filePath !== 'string' || filePath === '') process.exit(0);

  const base = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
  const absolute = path.resolve(base, filePath);
  const segments = absolute.split(/[\\/]+/);

  const isJs = path.extname(absolute).toLowerCase() === '.js';
  const inCourseApi = segments.includes('course-api');
  const inNodeModules = segments.includes('node_modules');
  if (!isJs || !inCourseApi || inNodeModules || !fs.existsSync(absolute)) {
    process.exit(0); // unrelated file
  }

  const result = spawnSync(process.execPath, ['--check', absolute], { encoding: 'utf8' });
  if (result.error) {
    console.error('check-js: could not run node --check: ' + result.error.message);
    process.exit(1); // non-blocking: the check itself failed
  }
  if (result.status !== 0) {
    console.error('JavaScript syntax error in ' + absolute + ':\n' + (result.stderr || '').trim());
    process.exit(2);
  }
  process.exit(0);
}
