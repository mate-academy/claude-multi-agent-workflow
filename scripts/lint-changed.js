// PostToolUse hook: lints the file Claude just edited with the ESLint setup of
// the project that file belongs to. Exit code 2 sends the errors back to Claude.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const CONFIGS = ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs'];

const { tool_input: input = {}, cwd = process.cwd() } = JSON.parse(fs.readFileSync(0, 'utf8'));
const project = path.resolve(process.env.CLAUDE_PROJECT_DIR || cwd);
const file = path.resolve(cwd, input.file_path || '');

const inside = path.relative(project, file);
if (!/\.[cm]?js$/.test(file) || inside.startsWith('..') || path.isAbsolute(inside)) process.exit(0);

// The closest folder with an ESLint config, without leaving the open project.
let root = path.dirname(file);
while (!CONFIGS.some((name) => fs.existsSync(path.join(root, name)))) {
  if (root === project || root === path.dirname(root)) process.exit(0);
  root = path.dirname(root);
}

const name = path.relative(root, file);
const eslint = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!fs.existsSync(eslint)) {
  console.log(JSON.stringify({ systemMessage: `api-quality: ${name} was not linted. Run "npm install" in ${root}.` }));
  process.exit(0);
}

const result = spawnSync(process.execPath, [eslint, name], { cwd: root, encoding: 'utf8' });
if (result.status !== 0) {
  console.error(`ESLint did not pass for ${name}. Fix this before you continue.\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
