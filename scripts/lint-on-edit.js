#!/usr/bin/env node
/**
 * PostToolUse hook: lint a JavaScript file right after Claude writes or edits it.
 *
 * Claude Code sends the tool call as JSON on stdin. If the edited file is
 * JavaScript inside a project that uses ESLint, run that project's own ESLint
 * on just that file. On lint errors, print them to stderr and exit 2, which
 * Claude Code feeds back to Claude so it can fix them straight away. If ESLint
 * itself fails (config error or crash, ESLint exit 2), can't start or times
 * out, that is reported the same way: it is never treated as a clean lint.
 *
 * Files the hook doesn't apply to (not JS, no ESLint in the project, bad
 * input) exit 0 quietly: a lint hook should never get in the way of
 * unrelated edits.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const JS_EXTENSIONS = new Set(['.js', '.cjs', '.mjs']);
const LINT_TIMEOUT_MS = 25000;

/** Read all of stdin as a string. */
function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

/** Pull the edited file's absolute path out of the hook payload, or null. */
function getEditedFile(raw) {
  try {
    const payload = JSON.parse(raw);
    const file = payload.tool_input && payload.tool_input.file_path;
    if (!file) return null;
    // Relative paths are relative to the session's working directory.
    return path.resolve(payload.cwd || process.cwd(), file);
  } catch {
    return null;
  }
}

/** True if this package.json lists eslint as a dependency. */
function usesEslint(pkgPath) {
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return Boolean(
      (pkg.devDependencies && pkg.devDependencies.eslint) ||
        (pkg.dependencies && pkg.dependencies.eslint)
    );
  } catch {
    return false;
  }
}

/** Walk up from the file to the nearest project folder that uses ESLint, or null. */
function findEslintProject(file) {
  let dir = path.dirname(file);
  while (true) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      // Stop at the first package.json: an outer project's ESLint config
      // wouldn't apply to a nested package anyway.
      return usesEslint(pkgPath) ? dir : null;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Locate the project's own ESLint entry point, or null if it isn't installed. */
function findEslintBin(projectDir) {
  try {
    // ESLint's "exports" field hides bin/eslint.js from require.resolve, but
    // package.json is exported, and its "bin" field names the CLI script.
    const pkgPath = require.resolve('eslint/package.json', { paths: [projectDir] });
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin && pkg.bin.eslint;
    return bin ? path.join(path.dirname(pkgPath), bin) : null;
  } catch {
    return null;
  }
}

function main() {
  const file = getEditedFile(readStdin());
  if (!file || !JS_EXTENSIONS.has(path.extname(file))) return 0;

  const projectDir = findEslintProject(file);
  if (!projectDir) return 0;

  const eslintBin = findEslintBin(projectDir);
  if (!eslintBin) return 0; // ESLint not installed yet (no npm install): skip.

  // Run with the current Node binary rather than a shell shim, so it works the
  // same on Windows, macOS and Linux.
  const result = spawnSync(process.execPath, [eslintBin, file], {
    cwd: projectDir,
    encoding: 'utf8',
    timeout: LINT_TIMEOUT_MS,
  });

  return reportResult(result, path.relative(projectDir, file));
}

/**
 * Turn ESLint's outcome into the hook's exit code.
 *
 * Only a clean run (ESLint exit 0) counts as success. Lint errors, an ESLint
 * crash or config error (exit 2), a process that failed to start, timed out
 * or was killed all exit 2, so Claude is told and never assumes the file
 * passed when it was never actually linted.
 */
function reportResult(result, relFile) {
  // spawnSync sets `error` when the process couldn't start or hit the timeout.
  if (result.error) {
    const reason = result.error.code === 'ETIMEDOUT'
      ? `timed out after ${LINT_TIMEOUT_MS / 1000}s`
      : `could not run (${result.error.code || result.error.message})`;
    return fail(`ESLint ${reason}, so ${relFile} was NOT linted.`);
  }
  // A null status means the process was killed by a signal before finishing.
  if (result.status === null) {
    return fail(`ESLint was killed (${result.signal}), so ${relFile} was NOT linted.`);
  }

  switch (result.status) {
    case 0:
      return 0; // Clean, or warnings only.
    case 1:
      return fail(`ESLint found errors in ${relFile} — fix them:\n${result.stdout}`);
    case 2:
      // Exit 2 is ESLint's own failure: a broken config, a missing plugin or
      // a crash. The file was not linted; the cause is in stderr.
      return fail(
        `ESLint could not lint ${relFile} (exit 2: configuration problem or crash). ` +
          `Fix it if your edit caused it (for example a change to eslint.config.js); ` +
          `otherwise tell the user lint is not running.\n${result.stderr || result.stdout}`
      );
    default:
      return fail(
        `ESLint exited with unexpected code ${result.status}, so ${relFile} may not be linted.\n` +
          `${result.stderr || result.stdout}`
      );
  }
}

/** Print a message for Claude on stderr and return the hook's blocking exit code. */
function fail(message) {
  process.stderr.write(message.trimEnd() + '\n');
  return 2;
}

process.exit(main());
