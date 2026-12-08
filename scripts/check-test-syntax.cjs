const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let event;
try { event = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
const filePath = event?.tool_input?.file_path;
if (typeof filePath !== 'string' || !/\.test\.js$/i.test(filePath)) return;

const cwd = typeof event.cwd === 'string' ? event.cwd : process.cwd();
const tests = path.resolve(cwd, 'course-api', 'tests');
let file;
let root;
try {
  root = fs.realpathSync(tests);
  file = fs.realpathSync(path.resolve(cwd, filePath));
  if (!fs.statSync(file).isFile()) return;
} catch { return; }

const relative = path.relative(root, file);
if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return;
const result = spawnSync(process.execPath, ['--check', file], {
  stdio: 'ignore', shell: false, timeout: 4000,
  env: { ...process.env, NODE_OPTIONS: '' },
});
if (result.status !== 0) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: {
    hookEventName: 'PostToolUse',
    additionalContext: 'A course API test did not pass the JavaScript syntax check. Inspect the edited test before continuing.',
  } }));
}
