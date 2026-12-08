// Run from the repo root: node --test tests/test-on-stop.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { randomUUID } = require('crypto');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'test-on-stop.js');
const PASS = 'node -e "process.exit(0)"';
const FAIL = 'node -e "console.log(\'boom\'); process.exit(1)"';

function project(t, config) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qg-test-'));
  const session = randomUUID();
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(path.join(os.tmpdir(), `quality-gate-${session}.changed`), { force: true });
  });
  if (config !== undefined) {
    fs.mkdirSync(path.join(root, '.claude'));
    const text = typeof config === 'string' ? config : JSON.stringify(config);
    fs.writeFileSync(path.join(root, '.claude', 'quality-gate.json'), text);
  }
  const hook = (event) =>
    spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify({ session_id: session, cwd: root, ...event }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: root },
      encoding: 'utf8',
    });
  return {
    root,
    edit: (file) =>
      hook({ hook_event_name: 'PostToolUse', tool_input: { file_path: path.resolve(root, file) } }),
    stop: (extra) => hook({ hook_event_name: 'Stop', stop_hook_active: false, ...extra }),
  };
}

function assertSilent(result) {
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
}

test('does nothing in a project that has not opted in', (t) => {
  const p = project(t);
  p.edit('app.js');
  assertSilent(p.stop());
});

test('does not run tests when nothing was edited', (t) => {
  const p = project(t, { testCommand: FAIL });
  assertSilent(p.stop());
});

test('ignores edits to docs and to files outside the project', (t) => {
  const p = project(t, { testCommand: FAIL });
  p.edit('README.md');
  p.edit('../elsewhere.js');
  assertSilent(p.stop());
});

test('passing tests let Claude stop and are not rerun without a new edit', (t) => {
  const p = project(t, { testCommand: PASS });
  p.edit('app.js');
  assertSilent(p.stop());
  fs.writeFileSync(
    path.join(p.root, '.claude', 'quality-gate.json'),
    JSON.stringify({ testCommand: FAIL }),
  );
  assertSilent(p.stop());
});

test('failing tests send Claude back with the output', (t) => {
  const p = project(t, { testCommand: FAIL });
  p.edit('app.js');
  const result = p.stop();
  assert.equal(result.status, 2);
  assert.match(result.stderr, /failed \(exit 1\)/);
  assert.match(result.stderr, /boom/);
});

test('a second failure warns the user instead of looping', (t) => {
  const p = project(t, { testCommand: FAIL });
  p.edit('app.js');
  assert.equal(p.stop().status, 2);
  const result = p.stop({ stop_hook_active: true });
  assert.equal(result.status, 0);
  assert.match(JSON.parse(result.stdout).systemMessage, /still failing/);
});

test('runs the command in the configured directory', (t) => {
  const p = project(t, {
    testCommand: 'node -e "process.exit(require(\'fs\').existsSync(\'here\') ? 0 : 1)"',
    cwd: 'api',
  });
  fs.mkdirSync(path.join(p.root, 'api'));
  fs.writeFileSync(path.join(p.root, 'api', 'here'), '');
  p.edit('api/app.js');
  assertSilent(p.stop());
});

test('a hanging test command is stopped and reported', (t) => {
  const p = project(t, { testCommand: 'node -e "setTimeout(() => {}, 30000)"', timeoutSeconds: 1 });
  p.edit('app.js');
  const started = Date.now();
  const result = p.stop();
  assert.equal(result.status, 0);
  assert.match(JSON.parse(result.stdout).systemMessage, /NOT verified/);
  assert.ok(Date.now() - started < 15000);
});

test('a broken config is reported, not run', (t) => {
  const p = project(t, '{ nope');
  p.edit('app.js');
  const result = p.stop();
  assert.equal(result.status, 0);
  assert.match(JSON.parse(result.stdout).systemMessage, /not valid JSON/);
});
