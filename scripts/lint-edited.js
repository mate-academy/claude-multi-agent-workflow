// PostToolUse hook: lint the JavaScript file that was just edited, using the
// project's own ESLint. Exit code 2 sends the lint errors back to Claude
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CONFIG_NAMES = ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'].map((ext) => `eslint.config.${ext}`);

// Return the closest directory at or above `start` that matches, or undefined
function findUp(start, matches) {
  let dir = start;
  while (!matches(dir)) {
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
  return dir;
}

function editedFile() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8')).tool_input.file_path;
  } catch {
    return undefined;
  }
}

function main() {
  const file = editedFile();
  if (typeof file !== 'string' || !/\.[cm]?js$/.test(file) || !fs.existsSync(file)) return;

  const configDir = findUp(path.dirname(file), (dir) =>
    CONFIG_NAMES.some((name) => fs.existsSync(path.join(dir, name))));
  if (!configDir) return;

  const eslintBin = path.join('node_modules', 'eslint', 'bin', 'eslint.js');
  const installDir = findUp(configDir, (dir) => fs.existsSync(path.join(dir, eslintBin)));
  if (!installDir) return;

  const result = spawnSync(process.execPath, [path.join(installDir, eslintBin), file], {
    cwd: configDir,
    encoding: 'utf8',
    timeout: 25000,
  });

  // A timeout, a signal or a failed start leaves no exit status
  if (result.error || result.status === null) {
    const reason = result.error ? result.error.message : `stopped by ${result.signal}`;
    process.stderr.write(`ESLint did not finish, ${file} was not linted: ${reason}\n`);
    process.exitCode = 1;
    return;
  }

  // ESLint exits with 1 for lint errors and 2 for a broken config or a crash
  if (result.status === 1 || result.status === 2) {
    process.stderr.write(result.stdout + result.stderr);
    process.exitCode = result.status === 1 ? 2 : 1;
  }
}

main();
