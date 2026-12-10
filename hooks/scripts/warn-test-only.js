const fs = require('fs');
const path = require('path');

const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|[\\/])(tests?|__tests__)[\\/]/;
const ONLY = /\b(describe|it|test)\.only\s*\(/;

let raw = '';
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return;
  }
  const file = input && input.tool_input && input.tool_input.file_path;
  if (!file || !TEST_FILE.test(file) || !fs.existsSync(file)) return;

  const hits = [];
  fs.readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (ONLY.test(line)) hits.push(i + 1);
    });
  if (hits.length === 0) return;

  const message =
    `${path.basename(file)} contains .only on line(s) ${hits.join(', ')}. ` +
    'It runs only that test and skips the rest of the suite. Remove .only before committing.';
  process.stdout.write(
    JSON.stringify({
      systemMessage: message,
      hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: message },
    }),
  );
});
