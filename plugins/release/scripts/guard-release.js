// PreToolUse hook: stop `git tag <version>` and `npm publish` when the changelog is behind.
// Exit code 2 blocks the command and shows stderr to Claude.
const fs = require('fs');
const path = require('path');

const GIT_TAG = /(?:^|[;&|\n(])\s*git(?:\s+-[Cc]\s+\S+)*\s+tag\b([^;&|\n]*)/;
const NOT_CREATING = /(^|\s)(-d|-l|-v|--delete|--list|--verify|--contains|--points-at)(\s|=|$)/;
const CHANGE_DIR = /(?:^|[;&|\n(])\s*(?:cd|pushd|Set-Location)\s+["']?([^"';&|\n]+?)["']?\s*(?=[;&|\n]|$)/;
const PUBLISH = /(^|[;&|\n]\s*)npm\s+publish\b/;

function projects(cwd) {
  const children = fs
    .readdirSync(cwd, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'node_modules' && !e.name.startsWith('.'))
    .map((e) => path.join(cwd, e.name));
  return [cwd, ...children].filter((dir) => fs.existsSync(path.join(dir, 'package.json')));
}

function hasEntry(dir, version) {
  const file = path.join(dir, 'CHANGELOG.md');
  if (!fs.existsSync(file)) return false;
  const escaped = version.replace(/[.+]/g, '\\$&');
  return new RegExp(`^##\\s*\\[?v?${escaped}(?![\\w.+-])`, 'm').test(fs.readFileSync(file, 'utf8'));
}

function packageVersion(dir) {
  return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
}

function problem(command, cwd) {
  const tag = command.match(GIT_TAG);
  if (tag && !NOT_CREATING.test(tag[1])) {
    const found = tag[1].match(/(?:^|[\s@/'"])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/);
    if (!found) return null;
    const version = found[1];
    const dirs = projects(cwd);
    if (dirs.length === 0) return null;
    if (!dirs.some((dir) => packageVersion(dir) === version && hasEntry(dir, version))) {
      return `Cannot tag ${version}: no project has that version in package.json with a matching CHANGELOG.md entry. Run /release:prepare first.`;
    }
  }
  if (PUBLISH.test(command)) {
    const moved = command.match(CHANGE_DIR);
    const base = moved ? path.resolve(cwd, moved[1]) : cwd;
    const found = fs.existsSync(base) ? projects(base) : [];
    const behind = (found[0] === base ? [base] : found).find((dir) => !hasEntry(dir, packageVersion(dir)));
    if (behind) return `Cannot publish: CHANGELOG.md has no entry for ${packageVersion(behind)}.`;
  }
  return null;
}

let raw = '';
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw);
    const message = problem(String(input.tool_input.command || ''), input.cwd || process.cwd());
    if (message) {
      console.error(message);
      process.exit(2);
    }
  } catch (error) {
    console.error(`release guard: ${error.message}`);
    process.exit(1);
  }
});
