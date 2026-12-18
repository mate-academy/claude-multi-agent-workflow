// PostToolUse hook: run the project's own ESLint with --fix on the file Claude just wrote.
// Exit 0: fixed or nothing to do. Exit 2: problems remain or ESLint failed; stderr goes back to Claude.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let file;
  try {
    file = JSON.parse(input).tool_input.file_path;
  } catch {
    process.exit(0);
  }
  if (!file || !/\.(c|m)?js$/.test(file) || !fs.existsSync(file)) process.exit(0);

  // Find the nearest folder above the file that has ESLint installed.
  let dir = path.dirname(path.resolve(file));
  let eslint;
  for (;;) {
    const candidate = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
    if (fs.existsSync(candidate)) { eslint = candidate; break; }
    const parent = path.dirname(dir);
    if (parent === dir) process.exit(0); // no ESLint in this project: do nothing
    dir = parent;
  }

  const run = spawnSync(process.execPath, [eslint, '--fix', path.resolve(file)], {
    cwd: dir,
    encoding: 'utf8',
  });
  if (run.status === 1) {
    process.stderr.write('ESLint fixed what it could. These problems remain:\n' + run.stdout);
    process.exit(2);
  }
  if (run.status !== 0) {
    // ESLint exit 2 (config or internal error), a signal, or a spawn failure.
    const detail = run.error ? run.error.message : (run.stderr || run.stdout);
    process.stderr.write(`ESLint failed (status ${run.status}):\n${detail}`);
    process.exit(2);
  }
  process.exit(0);
});
