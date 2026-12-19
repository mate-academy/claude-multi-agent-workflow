#!/usr/bin/env node
// PreToolUse guard for this plugin's subagents, wired in hooks/hooks.json for
// Bash and Edit|Write|NotebookEdit. Plugin agents ignore `hooks:` in their own
// frontmatter, so this one plugin-level hook applies each agent's limits by
// the `agent_type` Claude Code puts in the hook input.
//
// - Calls from the main session (no agent_type) or from agents not listed in
//   POLICIES pass through untouched: exit 0, no output.
// - For a listed agent, an allowed call exits 0. A denied call exits 2 with
//   the reason on stderr; Claude Code blocks it and shows the reason.
// - Any internal error also exits 2 (fail closed). hooks.json adds
//   `|| exit 2`, so a missing node or script blocks too.
'use strict';
const fs = require('fs');
const path = require('path');

const PLUGIN = 'code-quality';

// Bash profiles: exact npm commands (optionally `npm --prefix <dir> ...`) plus read-only git.
const NPM_COMMANDS = {
  reviewer: ['npm run lint', 'npm test'],
  'test-writer': ['npm run lint', 'npm test', 'npm run test:coverage'],
};

// Per agent: bash = an NPM_COMMANDS profile or null (no Bash at all);
// write = 'tests' (test files only), 'memory' (its own memory folder) or null.
const POLICIES = {
  [`${PLUGIN}:code-reviewer`]: { bash: 'reviewer', write: 'memory' },
  [`${PLUGIN}:code-reviewer-quick`]: { bash: null, write: null },
  [`${PLUGIN}:test-writer`]: { bash: 'test-writer', write: 'tests' },
};

const GIT_SUBCOMMANDS = new Set(['diff', 'log', 'status', 'show']);
const SAFE_GIT_FLAG =
  /^(--|--staged|--cached|--stat|--shortstat|--name-only|--name-status|--oneline|--patch|-p|--no-color|--short|-s|-b|--porcelain|-[0-9]+|-n[0-9]*|-U[0-9]+|--max-count=[0-9]+)$/;
// Refs, ranges and repo-relative paths. Never starts with '-', '~' or '/'.
const SAFE_ARG = /^[A-Za-z0-9._^@:][A-Za-z0-9._/~^@:+-]*$/;
// A ".." path segment leaves the repo; a range like A..B does not.
const PARENT_SEGMENT = /(^|\/)\.\.(\/|$)/;
// Anything outside this set (quotes ; | & $ ` < > ( ) { } * ? [ ] \ ! # newline tab) is shell syntax.
const SAFE_CHARS = /^[A-Za-z0-9 ._/~^@:+=-]*$/;
const TEST_DIRS = new Set(['tests', 'test', '__tests__']);

class Deny extends Error {}

function memoryDir(agentType) {
  return path.join('.claude', 'agent-memory', agentType.replace(':', '-'));
}

function checkBash(cmd, profile, agent) {
  if (!profile) throw new Deny(`${agent} may not run shell commands. Read the code instead.`);
  const allowed = NPM_COMMANDS[profile];
  const usage = `${agent} may only run: ${allowed.join(', ')} (optionally as npm --prefix <folder> ...), git diff/log/status/show (read-only flags only)`;

  if (typeof cmd !== 'string' || cmd.trim() === '') throw new Deny(`${agent}: no command given.`);
  if (!SAFE_CHARS.test(cmd)) {
    throw new Deny(`${agent}: shell operators, quotes and multi-line commands are not allowed. Run one allowed command at a time.`);
  }

  const trimmed = cmd.trim();
  let tokens = trimmed.split(/ +/);

  if (tokens[0] === 'npm' && tokens[1] === '--prefix') {
    const dir = tokens[2];
    if (!dir || !SAFE_ARG.test(dir) || PARENT_SEGMENT.test(dir)) {
      throw new Deny(`${usage}. The --prefix folder must be a path inside the project. Blocked: ${trimmed}`);
    }
    tokens = ['npm', ...tokens.slice(3)];
  }
  if (tokens[0] === 'npm') {
    if (allowed.includes(tokens.join(' '))) return;
    throw new Deny(`${usage}. Blocked: ${trimmed}`);
  }

  if (tokens[0] === 'git' && GIT_SUBCOMMANDS.has(tokens[1])) {
    const bad = tokens
      .slice(2)
      .find((t) => (t.startsWith('-') ? !SAFE_GIT_FLAG.test(t) : !SAFE_ARG.test(t) || PARENT_SEGMENT.test(t)));
    if (bad === undefined) return;
    throw new Deny(`${usage}. Flag or argument "${bad}" is not allowed. Blocked: ${trimmed}`);
  }

  throw new Deny(`${usage}. Blocked: ${trimmed}`);
}

// realpath of the deepest part of the path that exists, plus the rest.
// A dangling symlink on the way makes realpathSync throw, which fails closed.
function realResolve(p) {
  let current = path.resolve(p);
  const rest = [];
  for (;;) {
    try {
      fs.lstatSync(current);
      break;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) break;
      rest.unshift(path.basename(current));
      current = parent;
    }
  }
  return path.join(fs.realpathSync.native(current), ...rest);
}

function checkWrite(file, rule, agent, agentType, root) {
  const where =
    rule === 'tests'
      ? 'test files (inside a tests/, test/ or __tests__/ folder)'
      : rule === 'memory'
        ? `its memory folder ${memoryDir(agentType)}/`
        : null;
  const hint = where
    ? `${agent} may only write ${where}. Report problems instead of editing other files.`
    : `${agent} may not write files. Report problems instead.`;

  if (!where) throw new Deny(hint);
  if (typeof file !== 'string' || file === '') throw new Deny(`${agent}: no file path given. ${hint}`);

  const realRoot = realResolve(root);
  const target = realResolve(path.resolve(root, file));
  const rel = path.relative(realRoot, target);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) throw new Deny(`${hint} Blocked: ${file}`);

  if (rule === 'memory') {
    // Not realpath'd on purpose: a memory folder that is a symlink out of the project matches nothing.
    const mem = path.resolve(realRoot, memoryDir(agentType));
    if (target.startsWith(mem + path.sep)) return;
  } else {
    const dirs = rel.split(path.sep).slice(0, -1);
    if (dirs.some((d) => TEST_DIRS.has(d))) return;
  }
  throw new Deny(`${hint} Blocked: ${file}`);
}

function decide(input, env = process.env) {
  const agentType = input && input.agent_type;
  const policy = agentType && POLICIES[agentType];
  if (!policy) return; // main session or another agent: not ours to limit

  const agent = agentType.slice(PLUGIN.length + 1);
  const tool = input.tool_name;
  const toolInput = input.tool_input || {};
  const root = env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

  if (tool === 'Bash') return checkBash(toolInput.command, policy.bash, agent);
  if (tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
    return checkWrite(toolInput.file_path || toolInput.notebook_path, policy.write, agent, agentType, root);
  }
  // Any other tool: the matchers in hooks.json don't send it here.
}

function main() {
  const fail = (msg) => {
    fs.writeSync(2, `agent-guard: ${msg}; blocking for safety\n`);
    process.exit(2);
  };
  process.on('uncaughtException', (err) => fail(err.message));

  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  try {
    decide(input);
  } catch (err) {
    if (!(err instanceof Deny)) throw err;
    // writeSync: Node writes to pipes asynchronously on macOS, and exit could drop the reason.
    fs.writeSync(2, `${err.message}\n`);
    process.exit(2);
  }
  process.exit(0);
}

if (require.main === module) main();

module.exports = { POLICIES, PLUGIN, memoryDir };
