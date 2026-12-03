// PostToolUse hook: lint the file Claude just edited with the project's own
// ESLint. Lint errors exit 2, which sends stderr back to Claude to fix.
// Does nothing when the file isn't lintable or the project doesn't use ESLint.

const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const { spawnSync } = require('child_process');

const LINTABLE = /\.(js|cjs|mjs|jsx|ts|cts|mts|tsx)$/i;
const CONFIG = /^(eslint\.config\.(js|cjs|mjs|ts|cts|mts)|\.eslintrc(\.(js|cjs|json|ya?ml))?)$/;

function isInside(dir, target) {
  const rel = path.relative(dir, target);
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

// Nearest folder with an ESLint config, from the file up to the project root.
function findConfigDir(file, root) {
  let dir = path.dirname(file);
  while (isInside(root, dir)) {
    if (fs.readdirSync(dir).some((name) => CONFIG.test(name))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function findEslint(configDir) {
  try {
    const pkg = createRequire(path.join(configDir, 'noop.js')).resolve('eslint/package.json');
    return path.join(path.dirname(pkg), 'bin', 'eslint.js');
  } catch {
    return null; // Not installed.
  }
}

function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const edited = input.tool_input && input.tool_input.file_path;
  if (!edited || !LINTABLE.test(edited)) return 0;

  const cwd = input.cwd || process.cwd();
  const target = path.resolve(cwd, edited);
  if (!fs.existsSync(target)) return 0;

  // Resolve real paths so symlinks and Windows short names compare correctly.
  // ESLint configs are code, so never run one from outside the project.
  const root = fs.realpathSync.native(process.env.CLAUDE_PROJECT_DIR || cwd);
  const file = fs.realpathSync.native(target);
  if (!isInside(root, file)) return 0;

  const configDir = findConfigDir(file, root);
  const eslint = configDir && findEslint(configDir);
  if (!eslint) return 0;

  const result = spawnSync(process.execPath, [eslint, '--quiet', file], {
    cwd: configDir,
    encoding: 'utf8',
    timeout: 25000,
  });
  if (result.status === 0) return 0;
  if (result.status === 1) {
    console.error(`ESLint found errors in ${file}. Fix them:\n${result.stdout.trim()}`);
    return 2;
  }
  // ESLint itself failed, for example on a broken config. Not Claude's edit to fix.
  console.error(`Could not lint ${file}: ${(result.stderr || String(result.error || '')).trim()}`);
  return 1;
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`Lint hook failed: ${err.message}`);
  process.exitCode = 1;
}
