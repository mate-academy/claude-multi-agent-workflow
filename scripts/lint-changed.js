// PostToolUse hook: lint a JavaScript file under course-api/ right after Claude edits it.
// Reads the hook payload (JSON) from stdin. Always exits 0 so it warns but never blocks.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let filePath;
  try {
    filePath = JSON.parse(input).tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!filePath || !filePath.endsWith('.js')) process.exit(0);

  const abs = path.resolve(filePath);
  if (!abs.split(path.sep).includes('course-api')) process.exit(0);

  // Find the nearest package.json: that is the project whose eslint config applies.
  let dir = path.dirname(abs);
  while (!fs.existsSync(path.join(dir, 'package.json'))) {
    const parent = path.dirname(dir);
    if (parent === dir) process.exit(0);
    dir = parent;
  }

  // Skip quietly if dependencies are not installed yet.
  const eslintBin = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
  if (!fs.existsSync(eslintBin)) {
    console.error('lint-changed: eslint not installed in ' + dir + ' (run npm install there). Skipping.');
    process.exit(0);
  }

  // Run eslint through the Node binary directly: spawning npx.cmd fails on Windows without a shell.
  const result = spawnSync(process.execPath, [eslintBin, abs], { cwd: dir, encoding: 'utf8' });
  // eslint exits 0 on warnings too, so print any output, not just failures.
  const out = result.error ? String(result.error) : ((result.stdout || '') + (result.stderr || '')).trim();
  if (out) {
    console.error('lint-changed: eslint output for ' + path.relative(dir, abs) + ':\n' + out);
  }
  process.exit(0);
});
