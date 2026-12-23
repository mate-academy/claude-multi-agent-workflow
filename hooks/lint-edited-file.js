// PostToolUse hook: after Claude edits or writes a .js file, lint it with the
// ESLint install of the nearest package that has one, and send any errors
// back to Claude to fix.
// Exit 0 = nothing to report; exit 2 = stderr is shown to Claude.
const fs = require('fs');
const path = require('path');

// Walk up from the edited file to the nearest folder with ESLint installed.
function findEslintRoot(start) {
  let dir = start;
  for (;;) {
    if (fs.existsSync(path.join(dir, 'node_modules', 'eslint', 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let raw = '';
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', async () => {
  let filePath;
  try {
    filePath = JSON.parse(raw).tool_input.file_path;
  } catch {
    process.exit(0);
  }
  if (!filePath || !filePath.endsWith('.js')) process.exit(0);
  filePath = path.resolve(filePath);
  if (filePath.split(path.sep).includes('node_modules')) process.exit(0);

  const root = findEslintRoot(path.dirname(filePath));
  if (!root) process.exit(0); // No ESLint installed for this file: nothing to lint with.

  try {
    const { ESLint } = require(path.join(root, 'node_modules', 'eslint'));
    const eslint = new ESLint({ cwd: root });
    if (await eslint.isPathIgnored(filePath)) process.exit(0);
    const results = await eslint.lintFiles([filePath]);
    const errorCount = results.reduce((sum, r) => sum + r.errorCount, 0);
    if (errorCount === 0) process.exit(0);

    const formatter = await eslint.loadFormatter('stylish');
    process.stderr.write(
      `ESLint found ${errorCount} error(s) in ${path.relative(root, filePath)}. Fix them now:\n` +
        (await formatter.format(results)),
    );
    process.exit(2);
  } catch {
    // A broken or missing ESLint config shouldn't block the edit.
    process.exit(0);
  }
});
