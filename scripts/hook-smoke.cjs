const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const config = require('../hooks/hooks.json');
const root = path.resolve(__dirname, '..');
const [entry] = config.hooks.PostToolUse;
assert.equal(entry.matcher, 'Write|Edit');
assert.equal(entry.hooks[0].command, 'node "${CLAUDE_PLUGIN_ROOT}/scripts/check-test-syntax.cjs"');

function invoke(input) {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'check-test-syntax.cjs')], {
    input: typeof input === 'string' ? input : JSON.stringify(input), encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
const tests = path.join(root, 'course-api', 'tests');
const scratch = fs.mkdtempSync(path.join(tests, '.hook-smoke-'));
const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'kodree-hook-outside-'));
try {
  const valid = path.join(scratch, 'good.test.js');
  const invalid = path.join(scratch, 'bad.test.js');
  const external = path.join(outside, 'ignored.test.js');
  fs.writeFileSync(valid, 'module.exports = 42;');
  fs.writeFileSync(invalid, 'const = ;');
  fs.writeFileSync(external, 'const = ;');
  const payload = (file) => ({ cwd: root, tool_input: { file_path: path.relative(root, file) } });
  assert.equal(invoke(payload(valid)), '');
  assert.equal(invoke(payload(external)), '');
  assert.equal(invoke(payload(path.join(scratch, 'missing.test.js'))), '');
  assert.equal(invoke(payload(path.join(root, 'course-api', 'routes', 'users.js'))), '');
  assert.equal(invoke('not json'), '');
  assert.match(JSON.parse(invoke(payload(invalid))).hookSpecificOutput.additionalContext, /syntax check/);
  console.log('Hook smoke: valid, invalid, outside, missing, non-test and malformed cases pass.');
} finally {
  for (const name of ['good.test.js', 'bad.test.js']) fs.rmSync(path.join(scratch, name), { force: true });
  fs.rmSync(path.join(outside, 'ignored.test.js'), { force: true });
  fs.rmdirSync(scratch);
  fs.rmdirSync(outside);
}
