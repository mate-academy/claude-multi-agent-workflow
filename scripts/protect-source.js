#!/usr/bin/env node
'use strict';

/**
 * quality-assistant PreToolUse hook: protect course-api/ application source.
 *
 * Policy
 *   - Write/Edit inside  <project>/course-api/tests/   -> allowed
 *   - Write/Edit elsewhere inside <project>/course-api/ -> BLOCKED
 *   - Write/Edit outside <project>/course-api/          -> allowed
 *
 * IMPORTANT - what this is and is not
 *   This hook only inspects the Write and Edit tools (see hooks/hooks.json).
 *   It is a guardrail against accidental edits, NOT a complete filesystem
 *   security boundary. It does not stop Bash commands (sed -i, redirects,
 *   git checkout, npm install...), NotebookEdit, MCP filesystem tools, other
 *   programs, or edits made outside Claude Code. Do not rely on it for
 *   security. See "Known limitations" below.
 *
 * Protocol
 *   Input : hook JSON on stdin ({ cwd, tool_name, tool_input: { file_path } }).
 *   Exit 0: allow.
 *   Exit 2: block; stderr is shown to Claude as the reason.
 *   The hook FAILS CLOSED: malformed JSON, a missing or non-string file_path,
 *   a stdin error, or any path it cannot resolve with confidence blocks the
 *   operation (exit 2) instead of letting it through. The only "allow because
 *   there is nothing to protect" case is a project where every candidate
 *   location was inspected and none has a course-api/ folder (a missing folder,
 *   ENOENT/ENOTDIR). Permission errors and other unexpected filesystem errors
 *   while looking for course-api/ block.
 *
 * Symbolic links and junctions
 *   Every path is judged twice: as written, and with links resolved. The real
 *   location of tests/ is always <real course-api>/tests, never the resolved
 *   target of tests/ itself, so a tests/ that is a link into the application
 *   source does not make that source writable. The operation is allowed only
 *   when both views agree and neither is protected. A link that cannot be
 *   resolved (dangling, permission error, invalid path) blocks.
 *
 * Known limitations
 *   - Only the Write and Edit tools are checked (see above).
 *   - Check-then-write race: a link swapped between this check and the write
 *     is not detected.
 *   - Hard links are not detectable: a hard link in tests/ to a source file
 *     looks like an ordinary test file.
 *   - Windows 8.3 short names, alternate data streams and Git Bash style
 *     paths (/d/...) are not specially normalized.
 *   - Case sensitivity is assumed from the OS (insensitive on Windows and
 *     macOS, sensitive elsewhere); per-directory overrides are not detected.
 *   - Only a folder named exactly "course-api" is protected.
 *
 * Only built-in Node.js modules are used.
 */

const fs = require('node:fs');
const path = require('node:path');

const PROTECTED_NAME = 'course-api';
const ALLOWED_SUBDIR = 'tests';

// Windows and macOS file systems are case-insensitive by default.
const CASE_INSENSITIVE = process.platform === 'win32' || process.platform === 'darwin';

function fold(p) {
  return CASE_INSENSITIVE ? p.toLowerCase() : p;
}

/** True when `target` is `root` itself or lies below it. */
function isInside(root, target) {
  const rel = path.relative(fold(root), fold(target));
  if (rel === '') return true;
  // '..' means above root; an absolute result means a different drive (Windows).
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

/** True when `target` is strictly below `root` (not `root` itself). */
function isStrictlyInside(root, target) {
  return fold(path.resolve(root)) !== fold(path.resolve(target)) && isInside(root, target);
}

function isMissing(err) {
  return err && (err.code === 'ENOENT' || err.code === 'ENOTDIR');
}

/**
 * Resolve symlinks and junctions. The target of a Write may not exist yet, so
 * resolve the deepest existing ancestor and re-attach the remaining segments.
 * Anything that cannot be resolved with confidence throws, which the caller
 * turns into a block (fail closed):
 *   - a dangling link (a write through it would create its target),
 *   - permission errors and other unexpected failures,
 *   - invalid paths.
 */
function realpathStrict(p) {
  const rest = [];
  let current = p;
  for (;;) {
    try {
      const real = fs.realpathSync.native(current);
      return rest.length ? path.join(real, ...rest.reverse()) : real;
    } catch (err) {
      if (!isMissing(err)) throw err;
      let st = null;
      try {
        st = fs.lstatSync(current);
      } catch (statErr) {
        if (!isMissing(statErr)) throw statErr;
      }
      if (st && st.isSymbolicLink()) {
        throw new Error(`cannot resolve symbolic link or junction: ${current}`);
      }
      const parent = path.dirname(current);
      if (parent === current) throw new Error(`cannot resolve path: ${p}`);
      rest.push(path.basename(current));
      current = parent;
    }
  }
}

/**
 * True when `p` exists and is a directory; false when it genuinely does not
 * exist (ENOENT) or a path segment is not a directory (ENOTDIR), or when it
 * exists but is not a directory. Every other failure (permission denied,
 * I/O errors, invalid paths...) is rethrown so the caller fails closed: a
 * course-api/ that cannot be inspected must never be treated as absent.
 */
function isDirectory(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch (err) {
    if (isMissing(err)) return false;
    throw err;
  }
}

/**
 * Find the project root: the directory that contains course-api/.
 * It does NOT depend on where the plugin is installed. Order:
 *   1. CLAUDE_PROJECT_DIR (set by Claude Code), or its ancestors
 *   2. the payload's cwd, or its ancestors
 *   3. the target file's own ancestors
 * Returns null only when every candidate was inspected and none contains
 * course-api/ (then there is nothing to protect). If a candidate cannot be
 * inspected (permission denied or another unexpected error), this THROWS and
 * the caller blocks; an unreadable location is never skipped silently.
 */
function findProjectRoot(cwd, absTarget) {
  const starts = [];
  if (process.env.CLAUDE_PROJECT_DIR) starts.push(path.resolve(process.env.CLAUDE_PROJECT_DIR));
  if (cwd) starts.push(cwd);
  starts.push(path.dirname(absTarget));

  for (const start of starts) {
    let dir = start;
    for (;;) {
      if (isDirectory(path.join(dir, PROTECTED_NAME))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

/** 'protected' | 'tests' | 'outside' for one concrete (already resolved) path. */
function classify(protectedDir, testsDir, target) {
  if (!isInside(protectedDir, target)) return 'outside';
  if (isStrictlyInside(testsDir, target)) return 'tests';
  return 'protected';
}

function allow() {
  process.exit(0);
}

function block(...lines) {
  process.stderr.write(['BLOCKED by quality-assistant:', ...lines].join('\n') + '\n');
  process.exit(2);
}

function evaluate(raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    return block('hook input is not valid JSON, so the target file cannot be checked.', '(fail-closed)');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return block('hook input is not a JSON object, so the target file cannot be checked.', '(fail-closed)');
  }

  const toolInput = payload.tool_input;
  const filePath = toolInput && typeof toolInput.file_path === 'string' ? toolInput.file_path : '';
  if (!filePath) {
    return block('tool_input.file_path is missing or not a non-empty string, so the target file cannot be checked.', '(fail-closed)');
  }

  const cwd = typeof payload.cwd === 'string' && payload.cwd ? path.resolve(payload.cwd) : process.cwd();

  // Relative paths are resolved against the cwd from the payload; path.resolve
  // also collapses '.' and '..' segments, which neutralizes path traversal.
  const absTarget = path.resolve(cwd, filePath);

  let root;
  try {
    root = findProjectRoot(cwd, absTarget);
  } catch (err) {
    return block(
      'the project root (the folder containing course-api/) could not be determined, so the target file cannot be checked.',
      `(fail-closed) ${err.code || 'error'}: ${err.message}`
    );
  }
  if (!root) return allow(); // no course-api/ nearby: nothing to protect

  const protectedDir = path.join(root, PROTECTED_NAME);
  const testsDir = path.join(protectedDir, ALLOWED_SUBDIR);

  // View 1: the path as written.
  const lexical = classify(protectedDir, testsDir, absTarget);

  // View 2: links resolved. The allowed directory is <real course-api>/tests,
  // NOT the resolved target of tests/. If tests/ is a link into the source
  // tree, files reached through it resolve outside <real course-api>/tests
  // and are therefore classified as protected.
  const realProtected = realpathStrict(protectedDir);
  const realTests = path.join(realProtected, ALLOWED_SUBDIR);
  const realTarget = realpathStrict(absTarget);
  const real = classify(realProtected, realTests, realTarget);

  if (lexical === real && lexical !== 'protected') return allow();

  const reason =
    lexical === real
      ? `Only files inside ${PROTECTED_NAME}/${ALLOWED_SUBDIR}/ may be created or modified.`
      : 'The path crosses a symbolic link or junction that leads somewhere other than where it appears to be.';
  return block(
    `${absTarget}`,
    reason,
    `Application source, configuration and dependencies in ${PROTECTED_NAME}/ are protected.`,
    'If a test needs a source change, report it as a follow-up recommendation instead.'
  );
}

function main(raw) {
  try {
    evaluate(raw);
  } catch (err) {
    block('the target path could not be resolved safely, so the operation is refused.', `(fail-closed) ${err.message}`);
  }
}

let input = '';
let finished = false;
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', () => {
  if (finished) return;
  finished = true;
  main(input);
});
process.stdin.on('error', (err) => {
  if (finished) return;
  finished = true;
  block('hook input could not be read from stdin.', `(fail-closed) ${err.message}`);
});
