#!/usr/bin/env node
// PreToolUse hook (Bash) for subagents.
// Usage: node bash-allowlist.js <profile> <agent-name>
//   reviewer    -> npm run lint, npm test, read-only git diff/log/status/show
//   test-writer -> the above plus npm run test:coverage
// Git commands may only use the flags in SAFE_GIT_FLAG (exact match, so no
// --output or abbreviations of it). Shell syntax of any kind is denied.
// Absolute paths and ".." path segments are denied (git diff would switch to
// --no-index and print files outside the repo). Ranges like A..B are fine.
// Denies and errors both exit 2, which blocks the tool call. Invoke it with
// `|| exit 2` so a missing node or script also blocks.
'use strict';
const fs = require('fs');

function fail(msg) {
  fs.writeSync(2, `bash-allowlist: ${msg}; blocking for safety\n`);
  process.exit(2);
}
process.on('uncaughtException', (err) => fail(err.message));

const PROFILES = {
  reviewer: ['npm run lint', 'npm test'],
  'test-writer': ['npm run lint', 'npm test', 'npm run test:coverage'],
};
const GIT_SUBCOMMANDS = new Set(['diff', 'log', 'status', 'show']);
const SAFE_GIT_FLAG =
  /^(--|--staged|--cached|--stat|--shortstat|--name-only|--name-status|--oneline|--patch|-p|--no-color|--short|-s|-b|--porcelain|-[0-9]+|-n[0-9]*|-U[0-9]+|--max-count=[0-9]+)$/;
// Refs, ranges and repo-relative paths: HEAD~1..HEAD, HEAD:server.js, routes/users.js.
// Never starts with '-', '~' or '/'.
const SAFE_GIT_ARG = /^[A-Za-z0-9._^@:][A-Za-z0-9._/~^@:+-]*$/;
// A ".." path segment (../x, a/../b, ..) leaves the repo; a range (A..B) does not.
const PARENT_SEGMENT = /(^|\/)\.\.(\/|$)/;
// Anything outside this set (quotes, ; | & $ ` < > ( ) { } * ? [ ] \ ! # newline, tab) is shell syntax.
const SAFE_CHARS = /^[A-Za-z0-9 ._/~^@:+=-]*$/;

const [profile, agent = profile] = process.argv.slice(2);
if (!PROFILES[profile]) fail(`unknown profile "${profile}"`);

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const cmd = input && input.tool_input && input.tool_input.command;

// Deny with exit 2: Claude Code blocks the call and shows stderr to the agent.
// Exit 2 blocks even if the message were lost. writeSync, because Node writes
// to pipes asynchronously on macOS and process.exit could drop the output.
function deny(reason) {
  fs.writeSync(2, `${reason}\n`);
  process.exit(2);
}

const usage = `${agent} may only run: ${PROFILES[profile].join(', ')}, git diff/log/status/show (read-only flags only)`;

if (typeof cmd !== 'string' || cmd.trim() === '') deny(`${agent}: no command given.`);
if (!SAFE_CHARS.test(cmd)) {
  deny(`${agent}: shell operators, quotes and multi-line commands are not allowed. Run one allowed command at a time.`);
}

const trimmed = cmd.trim();
if (PROFILES[profile].includes(trimmed)) process.exit(0);

const tokens = trimmed.split(/ +/);
if (tokens[0] === 'git' && GIT_SUBCOMMANDS.has(tokens[1])) {
  const bad = tokens
    .slice(2)
    .find((t) => (t.startsWith('-') ? !SAFE_GIT_FLAG.test(t) : !SAFE_GIT_ARG.test(t) || PARENT_SEGMENT.test(t)));
  if (bad === undefined) process.exit(0);
  deny(`${usage}. Flag or argument "${bad}" is not allowed. Blocked: ${trimmed}`);
}

deny(`${usage}. Blocked: ${trimmed}`);
