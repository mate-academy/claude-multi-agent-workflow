#!/usr/bin/env node
// PostToolUse hook: lints the JavaScript file Claude just wrote or edited with
// the ESLint installed in that file's own project.
// Exit 2 sends lint errors back to Claude. Any problem in the hook itself exits 0,
// so a missing ESLint or a broken setup never blocks Claude's work.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const LINTABLE_EXTENSIONS = new Set(['.js', '.cjs', '.mjs']);
const ESLINT_CONFIG_FILES = ['eslint.config.js', 'eslint.config.cjs', 'eslint.config.mjs'];
const ESLINT_TIMEOUT_MS = 25000;

function readHookInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
}

// Walks up from the edited file to the nearest folder that has both an ESLint
// config and a local ESLint install. Returns null when there is none.
function findEslintProject(startDirectory) {
  let directory = startDirectory;
  while (true) {
    const hasConfig = ESLINT_CONFIG_FILES.some((name) => fs.existsSync(path.join(directory, name)));
    const eslintEntry = path.join(directory, 'node_modules', 'eslint', 'bin', 'eslint.js');
    if (hasConfig && fs.existsSync(eslintEntry)) {
      return { projectDirectory: directory, eslintEntry };
    }
    const parentDirectory = path.dirname(directory);
    if (parentDirectory === directory) return null;
    directory = parentDirectory;
  }
}

function main() {
  const hookInput = readHookInput();
  const editedFilePath = hookInput && hookInput.tool_input && hookInput.tool_input.file_path;
  if (!editedFilePath) return 0;

  const absoluteFilePath = path.resolve(hookInput.cwd || process.cwd(), editedFilePath);
  if (!LINTABLE_EXTENSIONS.has(path.extname(absoluteFilePath))) return 0;
  if (!fs.existsSync(absoluteFilePath)) return 0;

  const eslintProject = findEslintProject(path.dirname(absoluteFilePath));
  if (!eslintProject) return 0;

  const eslintRun = spawnSync(
    process.execPath,
    [eslintProject.eslintEntry, '--no-warn-ignored', absoluteFilePath],
    { cwd: eslintProject.projectDirectory, encoding: 'utf8', timeout: ESLINT_TIMEOUT_MS }
  );

  // ESLint exits 1 when the file has lint errors; 0 is clean, 2 is an ESLint setup error.
  if (eslintRun.status === 1) {
    process.stderr.write(
      `ESLint found errors in ${editedFilePath}. Fix them before moving on:\n${eslintRun.stdout}`
    );
    return 2;
  }
  return 0;
}

process.exit(main());
