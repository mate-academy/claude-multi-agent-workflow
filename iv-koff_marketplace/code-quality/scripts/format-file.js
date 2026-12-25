// PostToolUse hook: tidy the file Claude just wrote or edited.
// Uses the project's own Prettier and ESLint when installed; never downloads anything.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FORMATTABLE = new Set(['.js', '.cjs', '.mjs', '.jsx', '.ts', '.tsx', '.json']);
const LINTABLE = new Set(['.js', '.cjs', '.mjs', '.jsx']);

function findUp(start, stop, relative) {
  for (let dir = start; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, relative);
    if (fs.existsSync(candidate)) return { dir, bin: candidate };
    if (dir === stop || dir === path.dirname(dir)) return null;
  }
}

function run(tool, args) {
  try {
    execFileSync(process.execPath, [tool.bin, ...args], { cwd: tool.dir, stdio: 'ignore' });
  } catch {
    // Remaining lint errors must not fail the edit.
  }
}

function main(input) {
  const target = input.tool_input && input.tool_input.file_path;
  if (!target) return;

  const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
  const file = path.resolve(root, target);
  const inside = path.relative(root, file);
  if (inside.startsWith('..') || path.isAbsolute(inside)) return;
  if (inside.split(path.sep).some((part) => part === 'node_modules' || part === '.git')) return;

  const ext = path.extname(file).toLowerCase();
  if (!FORMATTABLE.has(ext) || !fs.existsSync(file)) return;

  // Trailing spaces can be meaningful inside template literals, so leave those files alone.
  const before = fs.readFileSync(file, 'utf8');
  let after = before.includes('`') ? before : before.replace(/[ \t]+(?=\r?$)/gm, '');
  if (after && !after.endsWith('\n')) after += before.includes('\r\n') ? '\r\n' : '\n';
  if (after !== before) fs.writeFileSync(file, after);

  const from = path.dirname(file);
  const prettier = findUp(from, root, 'node_modules/prettier/bin/prettier.cjs');
  if (prettier) run(prettier, ['--write', file]);
  const eslint = LINTABLE.has(ext) && findUp(from, root, 'node_modules/eslint/bin/eslint.js');
  if (eslint) run(eslint, ['--fix', file]);
}

let raw = '';
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  try {
    main(JSON.parse(raw));
  } catch (error) {
    console.error(`format hook: ${error.message}`);
    process.exit(1);
  }
});
