const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseCommand } = require('../hooks/parse-command');

const SCRIPT = path.join(__dirname, '..', 'hooks', 'quality-gate.js');

// Drop inherited GIT_* variables so nothing can point git at the real repo, and
// ignore user/system config so results do not depend on the machine.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
Object.assign(env, {
  GIT_CONFIG_GLOBAL: os.devNull,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CEILING_DIRECTORIES: fs.realpathSync(os.tmpdir()),
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
});

let dir;

test.beforeEach(() => {
  dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'quality-gate-'));
});

test.afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

function git(...args) {
  return execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function write(file, content) {
  const target = path.join(dir, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

// A repo with one commit and a clean working tree.
function initRepo() {
  git('init', '-q');
  write('app.js', 'original\n');
  git('add', '-A');
  git('commit', '-qm', 'initial');
}

function run(args, { cwd = dir, input = '' } = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, env, input, encoding: 'utf8' });
}

function guard(command, cwd = dir) {
  return run(['guard'], { input: JSON.stringify({ cwd, tool_input: { command } }) });
}

function mark(cwd = dir) {
  const result = run(['mark'], { cwd });
  assert.equal(result.status, 0, result.stderr);
  return result;
}

const assertBlocked = (result) => assert.equal(result.status, 2, `expected block. stderr: ${result.stderr}`);
const assertAllowed = (result) => assert.equal(result.status, 0, `expected allow. stderr: ${result.stderr}`);

// guard: which commands are gated

for (const command of [
  'git add .',
  'git commit -m "x"',
  'npm test && git commit -m "x"',
  'npm test;git add .',
  '(git add .)',
  'echo ok\ngit commit -m "x"',
  'git --no-pager commit -m "x"',
  'git -C . add .',
  'git -c core.editor=true commit',
]) {
  test(`guard blocks unchecked changes for ${JSON.stringify(command)}`, () => {
    initRepo();
    write('app.js', 'changed\n');
    assertBlocked(guard(command));
  });
}

for (const command of ['git status', 'git diff', 'git log --grep commit', 'ls -la', 'git commit-graph write']) {
  test(`guard allows ${JSON.stringify(command)} with unchecked changes`, () => {
    initRepo();
    write('app.js', 'changed\n');
    assertAllowed(guard(command));
  });
}

test('guard explains how to unblock when it blocks', () => {
  initRepo();
  write('app.js', 'changed\n');
  assert.match(guard('git add .').stderr, /code-quality-kit:check/);
});

test('guard allows a command prefixed with SKIP_QUALITY_CHECK=1', () => {
  initRepo();
  write('app.js', 'changed\n');
  assertAllowed(guard('SKIP_QUALITY_CHECK=1 git commit -m "x"'));
});

test('guard blocks when SKIP_QUALITY_CHECK=1 only appears in the commit message', () => {
  initRepo();
  write('app.js', 'changed\n');
  assertBlocked(guard('git commit -m "document SKIP_QUALITY_CHECK=1"'));
});

// guard: repository state and bad input

test('guard allows git commit on a clean working tree', () => {
  initRepo();
  assertAllowed(guard('git commit --allow-empty -m "x"'));
});

test('guard allows git add outside a git repository', () => {
  write('app.js', 'changed\n');
  assertAllowed(guard('git add .'));
});

test('guard blocks an untracked file in a repo with no commits', () => {
  git('init', '-q');
  write('new.js', 'new\n');
  assertBlocked(guard('git add .'));
});

test('guard uses the cwd from the hook input rather than the process cwd', () => {
  initRepo();
  write('app.js', 'changed\n');
  const input = JSON.stringify({ cwd: dir, tool_input: { command: 'git add .' } });
  assertBlocked(run(['guard'], { cwd: os.tmpdir(), input }));
});

for (const [label, input] of [
  ['empty stdin', ''],
  ['malformed JSON', '{not json'],
  ['JSON null', 'null'],
  ['no tool_input', '{}'],
]) {
  test(`guard does not block or crash on ${label}`, () => {
    assertAllowed(run(['guard'], { input }));
  });
}

// mark and fingerprint

test('mark reports the number of changed and untracked files', () => {
  initRepo();
  write('app.js', 'changed\n');
  write('new.js', 'new\n');
  assert.match(mark().stdout, /2 changed file\(s\)/);
});

test('mark unlocks git add for the checked changes', () => {
  initRepo();
  write('app.js', 'changed\n');
  mark();
  assertAllowed(guard('git add .'));
});

test('mark keeps git commit unlocked after the checked changes are staged', () => {
  initRepo();
  write('app.js', 'changed\n');
  write('new.js', 'new\n');
  mark();
  git('add', '-A');
  assertAllowed(guard('git commit -m "x"'));
});

test('mark keeps git commit unlocked after a checked file rename is staged', () => {
  initRepo();
  fs.renameSync(path.join(dir, 'app.js'), path.join(dir, 'renamed.js'));
  mark();
  git('add', '-A');
  assertAllowed(guard('git commit -m "x"'));
});

test('mark run from a subdirectory unlocks the repository', () => {
  initRepo();
  write('sub/new.js', 'new\n');
  mark(path.join(dir, 'sub'));
  assertAllowed(guard('git add .'));
});

test('mark unlocks a repo with no commits after files are staged', () => {
  git('init', '-q');
  write('new.js', 'new\n');
  mark();
  git('add', '-A');
  assertAllowed(guard('git commit -m "x"'));
});

for (const [label, file] of [
  ['a tracked file', 'app.js'],
  ['an untracked file', 'new.js'],
  ['a file with spaces in its name', 'my file.js'],
  ['a file with a non-ASCII name', 'caf\u00e9.js'],
]) {
  test(`guard blocks again after ${label} is edited after mark`, () => {
    initRepo();
    write(file, 'checked\n');
    mark();
    write(file, 'edited after check\n');
    assertBlocked(guard('git add .'));
  });
}

test('guard blocks again after a new file is added after mark', () => {
  initRepo();
  write('app.js', 'changed\n');
  mark();
  write('later.js', 'later\n');
  assertBlocked(guard('git add .'));
});

test('guard blocks again after a tracked file is deleted after mark', () => {
  initRepo();
  write('app.js', 'changed\n');
  mark();
  fs.rmSync(path.join(dir, 'app.js'));
  assertBlocked(guard('git add .'));
});

test('guard ignores edits to gitignored files after mark', () => {
  initRepo();
  write('.gitignore', 'debug.log\n');
  mark();
  write('debug.log', 'noise\n');
  assertAllowed(guard('git add .'));
});

// staged content, chains, other repositories

test('guard blocks committing staged content that differs from what was checked', () => {
  initRepo();
  write('app.js', 'checked\n');
  mark();
  write('app.js', 'unchecked\n');
  git('add', '-A');
  write('app.js', 'original\n');
  assertBlocked(guard('git commit -m "x"'));
});

test('guard allows committing the second checked file after the first is committed', () => {
  initRepo();
  write('one.js', '1\n');
  write('two.js', '2\n');
  mark();
  git('add', 'one.js');
  git('commit', '-qm', 'one');
  assertAllowed(guard('git add two.js && git commit -m "two"'));
});

test('guard blocks again after a mode change or a symlink retarget', () => {
  initRepo();
  fs.symlinkSync('missing-a', path.join(dir, 'link'));
  write('app.js', 'changed\n');
  mark();
  fs.chmodSync(path.join(dir, 'app.js'), 0o755);
  assertBlocked(guard('git add .'));
  fs.chmodSync(path.join(dir, 'app.js'), 0o644);
  assertAllowed(guard('git add .'));
  fs.rmSync(path.join(dir, 'link'));
  fs.symlinkSync('missing-b', path.join(dir, 'link'));
  assertBlocked(guard('git add .'));
});

for (const command of [
  'echo evil >> app.js && git commit -am x',
  'npm test && git commit -m x',
  'git checkout other -- app.js; git commit -m x',
  'git commit -m "$(touch new.js)"',
  'cd "$SOMEWHERE" && git add .',
  'git --git-dir .git commit -m x',
]) {
  test(`guard blocks ${JSON.stringify(command)} even after mark`, () => {
    initRepo();
    write('app.js', 'changed\n');
    mark();
    assertBlocked(guard(command));
  });
}

for (const command of ['/usr/bin/git commit -m x', 'bash -c "git commit -m x"', 'git stage .', 'git add . 2>&1']) {
  test(`guard gates ${JSON.stringify(command)}`, () => {
    initRepo();
    write('app.js', 'changed\n');
    assertBlocked(guard(command));
    mark();
    assertAllowed(guard(command));
  });
}

test('guard allows a checked commit with a heredoc message', () => {
  initRepo();
  write('app.js', 'changed\n');
  mark();
  git('add', '-A');
  assertAllowed(guard("git commit -F - <<'EOF'\nIt's done; git add $(rm -rf x)\nEOF"));
});

for (const command of ['echo "run git commit later"', 'git commit-tree HEAD', "cat <<'EOF'\ngit add .\nEOF"]) {
  test(`guard ignores ${JSON.stringify(command)}`, () => {
    initRepo();
    write('app.js', 'changed\n');
    assertAllowed(guard(command));
  });
}

test('guard checks the repository named by cd or -C', () => {
  initRepo();
  write('app.js', 'changed\n');
  assertBlocked(guard(`cd ${dir} && git add .`, os.tmpdir()));
  assertBlocked(guard(`git -C ${dir} add .`, os.tmpdir()));
});

test('guard blocks when the repository cannot be read', () => {
  initRepo();
  write('.git/index', 'corrupt');
  assertBlocked(guard('git add .'));
});

test('guard allows committing a checked new or retargeted symlink', () => {
  initRepo();
  fs.symlinkSync('app.js', path.join(dir, 'link'));
  for (const target of ['app.js', 'elsewhere']) {
    fs.rmSync(path.join(dir, 'link'));
    fs.symlinkSync(target, path.join(dir, 'link'));
    mark();
    git('add', '-A');
    assertAllowed(guard('git commit -m "x"'));
    git('commit', '-qm', target);
  }
});

test('parseCommand reads a nested substitution in a heredoc once', () => {
  const names = parseCommand('cat <<EOF\n$(echo $(id)) $(date)\nEOF')
    .filter((event) => event.type === 'command')
    .map((event) => event.words[0].text);
  assert.deepEqual(names, ['cat', 'id', 'echo', 'date']);
});

// command line

test('mark fails outside a git repository', () => {
  assert.notEqual(run(['mark']).status, 0);
});

test('an unknown mode exits 1 with a usage message', () => {
  const result = run(['bogus']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /usage:/);
});
