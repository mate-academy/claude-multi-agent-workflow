'use strict';

// Tests for scripts/protect-source.js. Run with:
//   node --test scripts/protect-source.test.js
//
// Every test builds a throwaway project in the OS temp directory and runs the
// hook as a child process, exactly as Claude Code does (JSON on stdin, exit
// code and stderr as the result). Symlink and junction tests are SKIPPED, not
// passed, when the platform or account cannot create links.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'protect-source.js');
const CASE_INSENSITIVE = process.platform === 'win32' || process.platform === 'darwin';

/** Run the hook with a payload (or raw stdin text) and return the result. */
function run({ payload, raw, cwd, script = SCRIPT, env = {}, nodeArgs = [] }) {
  const childEnv = { ...process.env };
  delete childEnv.CLAUDE_PROJECT_DIR;
  delete childEnv.CLAUDE_PLUGIN_ROOT;
  Object.assign(childEnv, env);
  return spawnSync(process.execPath, [...nodeArgs, script], {
    input: raw !== undefined ? raw : JSON.stringify(payload),
    cwd,
    env: childEnv,
    encoding: 'utf8',
  });
}

/** Build a temporary project (its folder name contains a space). */
function makeProject(t, name = 'my project') {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'qa-hook-')));
  const root = path.join(base, name);
  const api = path.join(root, 'course-api');
  const links = [];

  for (const dir of ['tests', 'routes', 'db']) {
    fs.mkdirSync(path.join(api, dir), { recursive: true });
  }
  const files = {
    'server.js': 'module.exports = {};\n',
    'package.json': '{}\n',
    'eslint.config.js': 'module.exports = [];\n',
    'CLAUDE.md': '# rules\n',
    'routes/users.js': 'module.exports = {};\n',
    'db/store.js': 'module.exports = {};\n',
    'tests/users.test.js': '// existing\n',
  };
  for (const [rel, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(api, rel), content);
  }
  fs.writeFileSync(path.join(root, 'README.md'), '# readme\n');

  const project = { base, root, api, links };
  t.after(() => {
    for (const link of links) {
      try {
        fs.unlinkSync(link);
      } catch (e) {
        try {
          fs.rmdirSync(link);
        } catch (e2) {
          /* already gone */
        }
      }
    }
    fs.rmSync(base, { recursive: true, force: true });
  });
  return project;
}

/** Create a link; returns false when the platform or account cannot. */
function tryLink(project, target, linkPath, type) {
  try {
    fs.symlinkSync(target, linkPath, type);
    project.links.push(linkPath);
    return true;
  } catch (err) {
    return false;
  }
}

function edit(project, filePath, { cwd = project.root, tool = 'Write', env } = {}) {
  return run({
    payload: { cwd, tool_name: tool, tool_input: { file_path: filePath } },
    cwd,
    env,
  });
}

function assertAllowed(res) {
  assert.equal(res.status, 0, `expected allow (0), got ${res.status}: ${res.stderr}`);
}

function assertBlocked(res, pattern = /BLOCKED by quality-assistant/) {
  assert.equal(res.status, 2, `expected block (2), got ${res.status}: ${res.stderr}`);
  assert.match(res.stderr, pattern);
}

// ---------------------------------------------------------------- allowed

test('allows a new test file inside course-api/tests (relative path)', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'course-api/tests/new.test.js'));
});

test('allows editing an existing test file (absolute path, Edit tool)', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, path.join(p.api, 'tests', 'users.test.js'), { tool: 'Edit' }));
});

test('allows a test file whose name contains spaces', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'course-api/tests/my new test.test.js'));
});

test('allows a nested path inside course-api/tests', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'course-api/tests/helpers/deep/util.js'));
});

test('allows a relative path when cwd is course-api itself', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'tests/users.test.js', { cwd: p.api }));
});

// ---------------------------------------------------------------- blocked

test('blocks application source (relative paths)', (t) => {
  const p = makeProject(t);
  for (const file of ['course-api/routes/users.js', 'course-api/server.js', 'course-api/db/store.js']) {
    assertBlocked(edit(p, file));
  }
});

test('blocks application source (absolute path, Edit tool)', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, path.join(p.api, 'routes', 'users.js'), { tool: 'Edit' }));
});

test('blocks configuration and docs inside course-api', (t) => {
  const p = makeProject(t);
  for (const file of ['package.json', 'eslint.config.js', 'CLAUDE.md', 'package-lock.json']) {
    assertBlocked(edit(p, path.join('course-api', file)));
  }
});

test('blocks creating a new file in course-api/ outside tests/', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, 'course-api/routes/brand-new.js'));
  assertBlocked(edit(p, 'course-api/newdir/file.js'));
});

test('blocks a sibling folder whose name merely starts with "tests"', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, 'course-api/tests-extra/file.js'));
});

test('the block message explains what is allowed', (t) => {
  const p = makeProject(t);
  const res = edit(p, 'course-api/routes/users.js');
  assertBlocked(res, /course-api\/tests\//);
  assert.match(res.stderr, /follow-up recommendation/);
});

// -------------------------------------------------------------- traversal

test('blocks traversal from tests/ into source', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, 'course-api/tests/../routes/users.js'));
  assertBlocked(edit(p, 'course-api/tests/../../course-api/server.js'));
  assertBlocked(edit(p, path.join(p.api, 'tests', '..', 'package.json')));
});

test('blocks traversal from a cwd inside tests/', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, '../server.js', { cwd: path.join(p.api, 'tests') }));
  assertBlocked(edit(p, '../../course-api/db/store.js', { cwd: path.join(p.api, 'tests') }));
});

test('traversal that leaves course-api/ for an unprotected file is allowed', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'course-api/tests/../../README.md'));
});

test('redundant "." and double separators do not confuse the check', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, './course-api/./tests//users.test.js'));
  assertBlocked(edit(p, './course-api/./routes//users.js'));
});

// ---------------------------------------------------------------- outside

test('allows files outside course-api/', (t) => {
  const p = makeProject(t);
  for (const file of ['README.md', 'agents/code-reviewer.md', 'scripts/new-script.js', '.claude-plugin/plugin.json']) {
    assertAllowed(edit(p, file));
  }
});

test('allows a sibling folder whose name merely starts with "course-api"', (t) => {
  const p = makeProject(t);
  assertAllowed(edit(p, 'course-api-extra/file.js'));
  assertAllowed(edit(p, 'my-course-api/file.js'));
});

test('allows any edit when the project has no course-api/ folder', (t) => {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'qa-hook-none-')));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const res = run({
    payload: { cwd: base, tool_name: 'Write', tool_input: { file_path: 'src/anything.js' } },
    cwd: base,
  });
  assertAllowed(res);
});

/**
 * Probe whether the file system holding `dir` is really case-insensitive by
 * creating a lower-case file and looking it up in upper case.
 */
function probeCaseInsensitive(dir) {
  const probe = path.join(dir, 'qa-case-probe');
  fs.writeFileSync(probe, '');
  try {
    return fs.existsSync(path.join(dir, 'QA-CASE-PROBE'));
  } finally {
    fs.rmSync(probe, { force: true });
  }
}

test('path case: matches the platform file-system convention', (t) => {
  const p = makeProject(t);
  // The hook assumes case sensitivity from the OS (a documented limitation).
  // Probe the real file system so a per-volume override (case-sensitive APFS,
  // case-insensitive Linux mount, ...) skips this test instead of failing it
  // or silently passing on a wrong assumption.
  if (probeCaseInsensitive(p.base) !== CASE_INSENSITIVE) {
    return t.skip('file system case sensitivity differs from the OS default the hook assumes (documented limitation)');
  }
  const res = edit(p, 'COURSE-API/package.json');
  if (CASE_INSENSITIVE) {
    assertBlocked(res); // same folder on Windows and macOS
  } else {
    assertAllowed(res); // a different, nonexistent folder on case-sensitive systems
  }
});

// ------------------------------- missing vs. unreadable course-api/ (fail closed)

// A preload script makes fs.statSync throw a chosen error for one exact path,
// which reproduces permission and I/O errors portably (chmod is not reliable on
// Windows, and tests may run as root elsewhere).
function makeFailingStatPreload(p) {
  const file = path.join(p.base, 'fail-stat.js');
  fs.writeFileSync(
    file,
    [
      "const fs = require('node:fs');",
      "const path = require('node:path');",
      'const original = fs.statSync;',
      'const fold = (x) => (process.platform === "win32" || process.platform === "darwin" ? x.toLowerCase() : x);',
      'fs.statSync = function (target, ...rest) {',
      '  if (fold(path.resolve(String(target))) === fold(path.resolve(process.env.QA_FAIL_PATH))) {',
      '    const err = new Error(process.env.QA_FAIL_CODE + ": injected by test");',
      '    err.code = process.env.QA_FAIL_CODE;',
      '    throw err;',
      '  }',
      '  return original.call(this, target, ...rest);',
      '};',
      '',
    ].join('\n')
  );
  return file;
}

function runWithStatFailure(p, failPath, code, filePath, cwd = p.root) {
  const preload = makeFailingStatPreload(p);
  return run({
    payload: { cwd, tool_name: 'Write', tool_input: { file_path: filePath } },
    cwd,
    env: { QA_FAIL_PATH: failPath, QA_FAIL_CODE: code },
    nodeArgs: ['--require', preload],
  });
}

test('allows a project with no course-api/ folder (genuinely missing directory)', (t) => {
  const p = makeProject(t);
  const empty = path.join(p.base, 'empty project');
  fs.mkdirSync(empty);
  const res = run({
    payload: { cwd: empty, tool_name: 'Write', tool_input: { file_path: 'src/new.js' } },
    cwd: empty,
  });
  assertAllowed(res);
});

test('treats a course-api that is a plain file as not a directory (allowed, not an error)', (t) => {
  const p = makeProject(t);
  const odd = path.join(p.base, 'odd project');
  fs.mkdirSync(odd);
  fs.writeFileSync(path.join(odd, 'course-api'), 'not a directory\n');
  const res = run({
    payload: { cwd: odd, tool_name: 'Write', tool_input: { file_path: 'src/new.js' } },
    cwd: odd,
  });
  assertAllowed(res);
});

for (const code of ['EACCES', 'EPERM', 'EIO', 'ELOOP']) {
  test(`fails closed when course-api/ cannot be inspected (${code}), even for a source file`, (t) => {
    const p = makeProject(t);
    const res = runWithStatFailure(p, p.api, code, 'course-api/routes/users.js');
    assertBlocked(res, /fail-closed/);
  });

  test(`fails closed on ${code} instead of treating course-api/ as absent (test file path)`, (t) => {
    const p = makeProject(t);
    // Without the error this exact edit is allowed, so a block proves the error decided it.
    assertAllowed(edit(p, 'course-api/tests/new.test.js'));
    const res = runWithStatFailure(p, p.api, code, 'course-api/tests/new.test.js');
    assertBlocked(res, /fail-closed/);
  });
}

test('fails closed when root detection hits an error on a nearer candidate (cannot be skipped)', (t) => {
  const p = makeProject(t);
  // cwd is course-api itself, so the first candidate probed is course-api/course-api.
  assertAllowed(edit(p, 'tests/new.test.js', { cwd: p.api }));
  const res = runWithStatFailure(p, path.join(p.api, 'course-api'), 'EACCES', 'tests/new.test.js', p.api);
  assertBlocked(res, /project root .* could not be determined/);
});

test('root detection errors on a source edit cannot silently allow it', (t) => {
  const p = makeProject(t);
  const res = runWithStatFailure(p, path.join(p.api, 'course-api'), 'EACCES', 'routes/users.js', p.api);
  assertBlocked(res, /fail-closed/);
});

test('still treats ENOENT from the same injected path as a missing directory (allowed)', (t) => {
  const p = makeProject(t);
  const res = runWithStatFailure(p, path.join(p.api, 'course-api'), 'ENOENT', 'tests/new.test.js', p.api);
  assertAllowed(res);
});

// ------------------------------------------------- plugin install location

test('works when the plugin is installed outside the project (script copied elsewhere)', (t) => {
  const p = makeProject(t);
  const installDir = path.join(p.base, 'plugin cache', 'quality-assistant', '0.1.0', 'scripts');
  fs.mkdirSync(installDir, { recursive: true });
  const installed = path.join(installDir, 'protect-source.js');
  fs.copyFileSync(SCRIPT, installed);
  const env = { CLAUDE_PLUGIN_ROOT: path.dirname(installDir) };

  const send = (file) =>
    run({
      payload: { cwd: p.root, tool_name: 'Write', tool_input: { file_path: file } },
      cwd: p.root,
      script: installed,
      env,
    });

  assertBlocked(send('course-api/routes/users.js'));
  assertAllowed(send('course-api/tests/new.test.js'));
  assertAllowed(send('README.md'));
});

test('uses CLAUDE_PROJECT_DIR when the payload cwd is somewhere else', (t) => {
  const p = makeProject(t);
  const elsewhere = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'qa-hook-cwd-')));
  t.after(() => fs.rmSync(elsewhere, { recursive: true, force: true }));
  const res = run({
    payload: { cwd: elsewhere, tool_name: 'Write', tool_input: { file_path: 'course-api/routes/users.js' } },
    cwd: elsewhere,
    env: { CLAUDE_PROJECT_DIR: p.root },
  });
  // Relative to the payload cwd this path is outside any project, so the hook
  // finds the project through CLAUDE_PROJECT_DIR but judges the real target.
  assert.equal(res.status, 0, res.stderr);
  const abs = run({
    payload: { cwd: elsewhere, tool_name: 'Write', tool_input: { file_path: path.join(p.api, 'routes', 'users.js') } },
    cwd: elsewhere,
    env: { CLAUDE_PROJECT_DIR: p.root },
  });
  assertBlocked(abs);
});

// ------------------------------------------------------------ fail closed

test('fails closed on malformed JSON', (t) => {
  const p = makeProject(t);
  assertBlocked(run({ raw: '{not json', cwd: p.root }), /not valid JSON/);
});

test('fails closed on empty stdin', (t) => {
  const p = makeProject(t);
  assertBlocked(run({ raw: '', cwd: p.root }), /not valid JSON/);
});

test('fails closed when the JSON is not an object', (t) => {
  const p = makeProject(t);
  for (const raw of ['null', '[]', '"text"', '42']) {
    assertBlocked(run({ raw, cwd: p.root }), /not a JSON object/);
  }
});

test('fails closed when tool_input is missing', (t) => {
  const p = makeProject(t);
  assertBlocked(run({ payload: { cwd: p.root, tool_name: 'Write' }, cwd: p.root }), /file_path/);
});

test('fails closed when file_path is missing, empty or not a string', (t) => {
  const p = makeProject(t);
  for (const tool_input of [{}, { file_path: '' }, { file_path: 42 }, { file_path: null }, { file_path: ['a'] }]) {
    assertBlocked(run({ payload: { cwd: p.root, tool_name: 'Write', tool_input }, cwd: p.root }), /file_path/);
  }
});

test('fails closed when the path cannot be resolved (embedded NUL character)', (t) => {
  const p = makeProject(t);
  assertBlocked(edit(p, 'course-api/tests/bad\u0000name.js'), /fail-closed/);
});

// ---------------------------------------------------- links and junctions

test('blocks a tests/ directory that is a link into the source tree', (t) => {
  const p = makeProject(t);
  fs.rmSync(path.join(p.api, 'tests'), { recursive: true });
  if (!tryLink(p, path.join(p.api, 'routes'), path.join(p.api, 'tests'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  // tests/users.js really is routes/users.js
  assertBlocked(edit(p, 'course-api/tests/users.js'));
  assertBlocked(edit(p, 'course-api/tests/brand-new.js'));
  assertBlocked(edit(p, 'course-api/tests/users.test.js'));
});

test('blocks a tests/ directory that is a link to the course-api root', (t) => {
  const p = makeProject(t);
  fs.rmSync(path.join(p.api, 'tests'), { recursive: true });
  if (!tryLink(p, p.api, path.join(p.api, 'tests'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  assertBlocked(edit(p, 'course-api/tests/server.js'));
  assertBlocked(edit(p, 'course-api/tests/package.json'));
});

test('blocks a tests/ directory that is a link to somewhere outside the project (conservative)', (t) => {
  const p = makeProject(t);
  const outside = path.join(p.base, 'outside dir');
  fs.mkdirSync(outside);
  fs.rmSync(path.join(p.api, 'tests'), { recursive: true });
  if (!tryLink(p, outside, path.join(p.api, 'tests'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  assertBlocked(edit(p, 'course-api/tests/new.test.js'), /symbolic link or junction/);
});

test('blocks a nested link inside tests/ that points at source', (t) => {
  const p = makeProject(t);
  if (!tryLink(p, path.join(p.api, 'db'), path.join(p.api, 'tests', 'sneaky'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  assertBlocked(edit(p, 'course-api/tests/sneaky/store.js'));
});

test('blocks a file symlink inside tests/ that points at a source file', (t) => {
  const p = makeProject(t);
  if (!tryLink(p, path.join(p.api, 'server.js'), path.join(p.api, 'tests', 'link.js'), 'file')) {
    return t.skip('cannot create file symlinks here (Windows needs Developer Mode or elevation)');
  }
  assertBlocked(edit(p, 'course-api/tests/link.js'));
});

test('blocks a dangling file symlink in tests/ (a write would create its target)', (t) => {
  const p = makeProject(t);
  const missingTarget = path.join(p.api, 'routes', 'not-yet-created.js');
  if (!tryLink(p, missingTarget, path.join(p.api, 'tests', 'dangling.js'), 'file')) {
    return t.skip('cannot create file symlinks here (Windows needs Developer Mode or elevation)');
  }
  assertBlocked(edit(p, 'course-api/tests/dangling.js'), /fail-closed|symbolic link/);
});

test('blocks a dangling directory link in tests/', (t) => {
  const p = makeProject(t);
  const goneDir = path.join(p.api, 'routes', 'gone');
  fs.mkdirSync(goneDir);
  if (!tryLink(p, goneDir, path.join(p.api, 'tests', 'dangling-dir'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  fs.rmdirSync(goneDir);
  assertBlocked(edit(p, 'course-api/tests/dangling-dir/new.js'));
});

test('blocks a link outside course-api/ that leads into source', (t) => {
  const p = makeProject(t);
  if (!tryLink(p, path.join(p.api, 'routes'), path.join(p.root, 'shortcut'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  assertBlocked(edit(p, 'shortcut/users.js'));
});

test('still allows normal test files when unrelated links exist', (t) => {
  const p = makeProject(t);
  const other = path.join(p.base, 'other');
  fs.mkdirSync(other);
  if (!tryLink(p, other, path.join(p.root, 'harmless'), 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  assertAllowed(edit(p, 'course-api/tests/new.test.js'));
  assertAllowed(edit(p, 'harmless/file.txt'));
});

test('allows tests/ when course-api itself is reached through a link', (t) => {
  const p = makeProject(t);
  const alias = path.join(p.base, 'alias');
  if (!tryLink(p, p.root, alias, 'junction')) {
    return t.skip('cannot create directory links/junctions here');
  }
  const send = (file) =>
    run({ payload: { cwd: alias, tool_name: 'Write', tool_input: { file_path: file } }, cwd: alias });
  assertAllowed(send('course-api/tests/new.test.js'));
  assertBlocked(send('course-api/routes/users.js'));
});
