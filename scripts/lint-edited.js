// PostToolUse hook: lint a JS file Claude just wrote or edited, using the project's eslint.
const { spawnSync } = require('child_process');
const fs = require('fs');

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  let file;
  try { file = JSON.parse(input).tool_input.file_path; } catch { return; }
  if (!file || !file.endsWith('.js') || !fs.existsSync(file)) return;
  const r = spawnSync('npx', ['eslint', '--fix', file], { encoding: 'utf8', shell: true });
  if (r.status !== 0) {
    process.stderr.write(r.stdout + r.stderr);
    process.exit(2); // feed lint errors back to Claude
  }
});
