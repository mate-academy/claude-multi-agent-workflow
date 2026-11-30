// PostToolUse hook: lint the file Claude just wrote with the project's own ESLint.
// Exit 2 sends errors back to Claude. Exit 1 reports a broken setup without blocking.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const LINTABLE = new Set(['.js', '.cjs', '.mjs', '.jsx']);
const CONFIG_NAMES = ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'].map((ext) => `eslint.config.${ext}`);
const MAX_LINES = 20;

async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function isInside(root, target) {
  const rel = path.relative(root, target);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

// Nearest directory with a flat config, walking up from the file to the project root.
function findConfigDir(file, root) {
  let dir = path.dirname(file);
  for (;;) {
    if (CONFIG_NAMES.some((name) => fs.existsSync(path.join(dir, name)))) return dir;
    if (!isInside(root, dir)) return null;
    dir = path.dirname(dir);
  }
}

function loadESLint(configDir) {
  const projectRequire = createRequire(path.join(configDir, 'noop.js'));
  try {
    projectRequire.resolve('eslint');
  } catch {
    return null; // The project has not installed ESLint.
  }
  return projectRequire('eslint').ESLint;
}

async function main() {
  const input = await readInput();
  const filePath = input.tool_input && input.tool_input.file_path;
  if (!filePath || !LINTABLE.has(path.extname(filePath).toLowerCase())) return;

  const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
  const file = path.resolve(root, filePath);
  if (!isInside(root, file) || !fs.existsSync(file)) return;

  const configDir = findConfigDir(file, root);
  if (!configDir) return;

  const ESLint = loadESLint(configDir);
  if (!ESLint) return;

  const eslint = new ESLint({ cwd: configDir });
  if (await eslint.isPathIgnored(file)) return;

  const results = await eslint.lintText(fs.readFileSync(file, 'utf8'), { filePath: file });
  const messages = results.flatMap((result) => result.messages);
  if (messages.length === 0) return;

  const name = path.relative(root, file).split(path.sep).join('/');
  const lines = messages
    .slice(0, MAX_LINES)
    .map((m) => `${name}:${m.line}:${m.column} ${m.severity === 2 ? 'error' : 'warning'} ${m.message} (${m.ruleId || 'parse'})`);
  if (messages.length > MAX_LINES) lines.push(`...and ${messages.length - MAX_LINES} more`);
  const report = `ESLint found problems in ${name}:\n${lines.join('\n')}`;

  if (messages.some((m) => m.severity === 2)) {
    process.stderr.write(`${report}\n`);
    process.exitCode = 2;
  } else {
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: report },
    }));
  }
}

main().catch((error) => {
  process.stderr.write(`quality-gate lint hook skipped: ${error.message}\n`);
  process.exitCode = 1;
});
