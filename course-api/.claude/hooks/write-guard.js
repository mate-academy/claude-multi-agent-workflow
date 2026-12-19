#!/usr/bin/env node
// PreToolUse hook (Edit|Write|NotebookEdit) for subagents.
// Usage: node write-guard.js <allowed-dir> <agent-name>
// Allows a write only when the target, with ".." and symlinks resolved, is a
// file inside <project>/<allowed-dir>/. Fails closed: any error (bad input,
// dangling symlink, missing argument) exits 2, as does a deny; both block.
// Invoke it with `|| exit 2` so a missing node or script also blocks.
'use strict';
const fs = require('fs');
const path = require('path');

function fail(msg) {
  fs.writeSync(2, `write-guard: ${msg}; blocking for safety\n`);
  process.exit(2);
}
process.on('uncaughtException', (err) => fail(err.message));

// Deny with exit 2: Claude Code blocks the call and shows stderr to the agent.
// Exit 2 blocks even if the message were lost. writeSync, because Node writes
// to pipes asynchronously on macOS and process.exit could drop the output.
function deny(reason) {
  fs.writeSync(2, `${reason}\n`);
  process.exit(2);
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

const [allowedDir, agent = 'agent'] = process.argv.slice(2);
if (!allowedDir) fail('no allowed directory given');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const toolInput = (input && input.tool_input) || {};
const file = toolInput.file_path || toolInput.notebook_path;

const root = realResolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
// path.resolve drops a trailing slash ("tests/" works like "tests"). The
// symlinks are not resolved on purpose: if allowedDir is itself a symlink out
// of the project, nothing matches and every write is denied.
const allowed = path.resolve(root, allowedDir);
const hint = `${agent} may only write files under ${allowedDir.replace(/\/$/, '')}/. Report problems instead of editing other files.`;

if (typeof file !== 'string' || file === '') deny(`${agent}: no file path given. ${hint}`);

const target = realResolve(path.resolve(root, file));
if (target.startsWith(allowed + path.sep)) process.exit(0);

deny(`${hint} Blocked: ${file}`);
