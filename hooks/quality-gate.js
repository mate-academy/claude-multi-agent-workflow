#!/usr/bin/env node
// Quality gate for git add / git commit.
//
//   quality-gate.js guard  - PreToolUse hook. Reads the hook JSON on stdin and
//                            blocks `git add` / `git commit` unless the check
//                            command has passed for the current changes.
//   quality-gate.js mark   - Called by the check command when its verdict is
//                            Ready. Records a signature for each changed file.
//
// A signature is the file's git mode and object id. `git add` requires every
// changed file on disk to match its record; `git commit` requires staged content
// to match too. Committing some of the checked files leaves the rest unlocked.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseCommand } = require('./parse-command');

const GATED = new Set(['add', 'stage', 'commit']);
// Commands that may run before git add/commit without changing any file.
const HARMLESS = new Set(['cd', 'cat', 'echo', 'printf', 'pwd', 'true', ':']);
const HARMLESS_GIT = new Set([...GATED, 'status', 'diff', 'log', 'show', 'rev-parse']);
const WRAPPERS = new Set(
  'env command exec time nohup sudo nice xargs timeout if then elif else while until do ! {'.split(' ')
);
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash']);
const VALUE_OPTIONS = new Set(['-c', '--namespace', '--config-env', '--exec-path', '--super-prefix']);
const ASSIGNMENT = /^([A-Za-z_]\w*)=(.*)$/s;

function git(args, cwd, input) {
  return execFileSync('git', args, {
    cwd,
    input,
    encoding: 'utf8',
    env: { ...process.env, LC_ALL: 'C' },
    maxBuffer: 256 * 1024 * 1024,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  });
}

const records = (output) => output.split('\0').filter(Boolean);

// Returns null when `cwd` is not inside a git work tree. Other errors are thrown.
function repoRoot(cwd) {
  try {
    return git(['rev-parse', '--show-toplevel'], cwd).replace(/\r?\n$/, '');
  } catch (error) {
    if (/not a git repository|must be run in a work tree/.test(String(error.stderr))) return null;
    throw error;
  }
}

// Maps path to "<mode> <oid>" from `ls-files -s` or `ls-tree -r` output.
function entries(output, pattern) {
  const map = new Map();
  for (const record of records(output)) {
    const tab = record.indexOf('\t');
    const [, mode, oid] = pattern.exec(record.slice(0, tab));
    map.set(record.slice(tab + 1), `${mode} ${oid}`);
  }
  return map;
}

// Signatures of the files as they are on disk.
function diskSignatures(root, files, index) {
  let trustModes = true;
  try {
    trustModes = git(['config', '--bool', 'core.filemode'], root).trim() !== 'false';
  } catch {
    // unset: git's default is true
  }
  const result = new Map();
  const regular = [];
  for (const file of files) {
    const full = path.join(root, file);
    let stat;
    try {
      stat = fs.lstatSync(full);
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
      result.set(file, 'deleted');
      continue;
    }
    if (stat.isSymbolicLink()) {
      // Git stores a symlink as a blob holding the target path.
      const target = fs.readlinkSync(full, 'buffer');
      result.set(file, `120000 ${git(['hash-object', '--stdin'], root, target).trim()}`);
    } else if (stat.isDirectory()) {
      const nested = fs.existsSync(path.join(full, '.git'));
      result.set(file, nested ? `160000 ${git(['rev-parse', 'HEAD'], full).trim()}` : index.get(file) || 'directory');
    } else {
      const executable = stat.mode & 0o100 ? '100755' : '100644';
      const staged = index.get(file);
      regular.push({ file, mode: !trustModes && staged ? staged.split(' ')[0] : executable });
    }
  }
  for (let start = 0; start < regular.length; start += 500) {
    const chunk = regular.slice(start, start + 500);
    const oids = git(['hash-object', '--', ...chunk.map(({ file }) => file)], root).split('\n');
    chunk.forEach(({ file, mode }, n) => result.set(file, `${mode} ${oids[n]}`));
  }
  return result;
}

// Everything that differs from the last commit, on disk or in the index.
function changes(root) {
  const names = (args) => records(git([...args, '-z'], root));
  const files = [
    ...new Set([
      ...names(['diff', '--no-renames', '--name-only']),
      ...names(['diff', '--cached', '--no-renames', '--name-only']),
      ...names(['ls-files', '--others', '--exclude-standard']),
    ]),
  ].sort();

  const index = entries(git(['ls-files', '-s', '-z'], root), /^(\d+) (\w+)/);
  let head = new Map();
  let hasCommits = true;
  try {
    git(['rev-parse', '--verify', '-q', 'HEAD'], root);
  } catch {
    hasCommits = false;
  }
  if (hasCommits) head = entries(git(['ls-tree', '-r', '-z', 'HEAD'], root), /^(\d+) \w+ (\w+)/);
  return { files, index, head, disk: diskSignatures(root, files, index) };
}

function markerPath(root) {
  return path.resolve(root, git(['rev-parse', '--git-path', 'code-quality-check'], root).replace(/\r?\n$/, ''));
}

function readMarker(root) {
  try {
    return new Map(JSON.parse(fs.readFileSync(markerPath(root), 'utf8')));
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError || error instanceof TypeError) return new Map();
    throw error;
  }
}

function isChecked(root, committing) {
  const { files, index, head, disk } = changes(root);
  const checked = readMarker(root);
  return files.every((file) => {
    const committed = head.get(file) || 'deleted';
    const versions = [disk.get(file)];
    if (committing) versions.push(index.get(file) || 'deleted');
    return versions.every((version) => version === committed || version === checked.get(file));
  });
}

// Splits a command's words into leading assignments, program name and arguments.
function program(words) {
  const assignments = new Map();
  let i = 0;
  let wrapper = null;
  for (; i < words.length; i += 1) {
    const { text } = words[i];
    const assignment = ASSIGNMENT.exec(text);
    if (assignment) assignments.set(assignment[1], assignment[2]);
    else if (WRAPPERS.has(path.basename(text))) wrapper = path.basename(text);
    else if (!(wrapper && (text.startsWith('-') || (wrapper === 'timeout' && /^[\d.]+[smhd]?$/.test(text))))) break;
  }
  const name = i < words.length ? path.basename(words[i].text) : '';
  return { name, args: words.slice(i + 1), assignments };
}

function resolveDir(base, word) {
  if (base === null || !word || word.dynamic || word.text === '-') return null;
  return path.resolve(base, word.text.replace(/^~(?=$|\/)/, os.homedir()));
}

// Reads git's global options to find the subcommand and the directory it uses.
function gitCall(args, cwd) {
  let dir = cwd;
  let redirected = false;
  let i = 0;
  for (; i < args.length && args[i].text.startsWith('-'); i += 1) {
    const { text } = args[i];
    if (text === '-C') dir = resolveDir(dir, args[(i += 1)]);
    else if (/^--(git-dir|work-tree)(=|$)/.test(text)) {
      redirected = true;
      if (!text.includes('=')) i += 1;
    } else if (VALUE_OPTIONS.has(text)) i += 1;
  }
  return { subcommand: args[i] ? args[i].text : '', dir: redirected ? null : dir };
}

// Walks the command line and returns each git add/commit it would run.
function findGated(command, startDir) {
  const found = [];
  let cwd = startDir;
  let unsafe = false; // something earlier on the line may change files
  const saved = [];

  const walk = (events) => {
    for (const event of events) {
      if (event.type === 'open') saved.push(cwd);
      else if (event.type === 'close') cwd = saved.length ? saved.pop() : cwd;
      else visit(event);
    }
  };
  const visit = ({ words, writes, next }) => {
    const { name, args, assignments } = program(words);
    unsafe = unsafe || writes;
    if (SHELLS.has(name) || name === 'eval') {
      const flag = args.findIndex(({ text }) => /^-[a-z]*c[a-z]*$/.test(text));
      const script = name === 'eval' ? args.map(({ text }) => text).join(' ') : flag >= 0 && args[flag + 1]?.text;
      if (script) {
        saved.push(cwd);
        walk(parseCommand(script));
        cwd = saved.pop();
        return;
      }
    }
    if (name === 'git') {
      const { subcommand, dir } = gitCall(args, cwd);
      if (GATED.has(subcommand) && assignments.get('SKIP_QUALITY_CHECK') !== '1') {
        const elsewhere = assignments.has('GIT_DIR') || assignments.has('GIT_WORK_TREE');
        found.push({ subcommand, dir: elsewhere ? null : dir, unsafe });
      }
      unsafe = unsafe || !HARMLESS_GIT.has(subcommand);
      return;
    }
    if (name === 'cd' && next !== '|' && next !== '&') {
      cwd = next === '||' ? null : resolveDir(cwd, args[0] || { text: '~' });
    }
    unsafe = unsafe || (name !== '' && !HARMLESS.has(name));
  };

  walk(parseCommand(command));
  return found;
}

// Returns why the command must be blocked, or null to allow it.
function refusal(command, startDir) {
  for (const { subcommand, dir, unsafe } of findGated(command, startDir)) {
    if (dir === null) {
      return 'cannot tell which repository this git command uses. Use a literal path with `cd` or `git -C`.';
    }
    const root = repoRoot(dir);
    if (root === null) continue;
    if (unsafe) {
      return 'earlier steps on this line could change files after the check. Run git add/commit as its own command.';
    }
    if (!isChecked(root, subcommand === 'commit')) {
      return (
        'code-quality check has not passed for the current changes.\n' +
        'Run /code-quality-kit:check first. Once its verdict is Ready, retry this git command.\n' +
        'If files were edited after the check, run it again. If older content is staged, run git add first.'
      );
    }
  }
  return null;
}

function guard() {
  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return; // unreadable input: never block
  }
  const command = input?.tool_input?.command;
  if (typeof command !== 'string') return;

  let reason;
  try {
    reason = refusal(command, input.cwd || process.cwd());
  } catch (error) {
    reason = `the check could not run: ${error.message}`;
  }
  if (reason === null) return;
  process.stderr.write(`Blocked: ${reason}\n`);
  process.exitCode = 2;
}

function mark() {
  const root = repoRoot(process.cwd());
  if (root === null) throw new Error('not a git repository');
  const { files, disk } = changes(root);
  fs.writeFileSync(markerPath(root), JSON.stringify(files.map((file) => [file, disk.get(file)])));
  console.log(`Quality check recorded for ${files.length} changed file(s). git add/commit is now allowed.`);
}

const mode = process.argv[2];
if (mode === 'mark') mark();
else if (mode === 'guard') guard();
else {
  console.error('usage: quality-gate.js guard|mark');
  process.exit(1);
}
