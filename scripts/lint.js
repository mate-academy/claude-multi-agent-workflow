// PostToolUse hook: lint the JavaScript file Claude just wrote or edited.
// Exit code 2 sends stderr back to Claude so it can fix the problems.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = input.tool_input && input.tool_input.file_path;
if (!file || !/\.(js|cjs|mjs)$/.test(file)) process.exit(0);

const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd);
const target = path.resolve(projectDir, file);
if (!target.startsWith(projectDir + path.sep)) process.exit(0);

// Walk up from the file to the closest folder that has ESLint installed.
let dir = path.dirname(target);
let eslint;
while (true) {
  const candidate = path.join(dir, 'node_modules', 'eslint', 'bin', 'eslint.js');
  if (fs.existsSync(candidate)) { eslint = candidate; break; }
  if (dir === projectDir) process.exit(0); // no ESLint: nothing to check
  dir = path.dirname(dir);
}

const result = spawnSync(process.execPath, [eslint, target], { cwd: dir, encoding: 'utf8' });
if (result.status === 0) process.exit(0);

// ESLint exits 1 for lint errors and 2 when it cannot run (e.g. no config).
process.stderr.write(result.stdout + result.stderr);
process.exit(result.status === 1 ? 2 : 1);
