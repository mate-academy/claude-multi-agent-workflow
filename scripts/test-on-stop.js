// Runs the project's tests when Claude tries to finish after editing files.
// Opt in per project with .claude/quality-gate.json: { "testCommand": "npm test" }
//
// PostToolUse (Edit|Write): remember that something changed.
// Stop: if something changed, run the tests. A failure sends Claude back once;
// if the tests still fail after that, the user is told and Claude may stop.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const CONFIG = path.join('.claude', 'quality-gate.json');
const DOCS = /\.(md|mdx|txt|rst)$/i;
const DEFAULT_TIMEOUT = 120;
const MAX_TIMEOUT = 570; // stays below the hook timeout in hooks.json
const OUTPUT_TAIL = 4000;

function tellUser(message) {
  process.stdout.write(JSON.stringify({ systemMessage: `quality-gate: ${message}` }));
}

function isInside(root, file) {
  const rel = path.relative(root, file);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
}

function killTree(pid) {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/t', '/f']);
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // The process already exited.
  }
}

function runTests(command, cwd, seconds) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd,
      shell: true,
      detached: process.platform !== 'win32',
      env: { ...process.env, CI: 'true' }, // keeps most runners out of watch mode
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let timedOut = false;
    const keep = (chunk) => {
      output = (output + chunk).slice(-OUTPUT_TAIL);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, seconds * 1000);
    const done = (status) => {
      clearTimeout(timer);
      resolve({ status, timedOut, output });
    };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    child.on('error', (error) => {
      keep(error.message);
      done(null);
    });
    child.on('close', done);
  });
}

async function main() {
  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return;
  }

  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd;
  if (!root || !input.session_id) return;
  const configFile = path.join(root, CONFIG);
  if (!fs.existsSync(configFile)) return;

  const session = String(input.session_id).replace(/[^\w-]/g, '');
  const marker = path.join(os.tmpdir(), `quality-gate-${session}.changed`);

  if (input.hook_event_name === 'PostToolUse') {
    const edited = input.tool_input && input.tool_input.file_path;
    if (edited && !DOCS.test(edited) && isInside(root, path.resolve(root, edited))) {
      fs.writeFileSync(marker, '');
    }
    return;
  }
  if (input.hook_event_name !== 'Stop' || !fs.existsSync(marker)) return;

  let config;
  try {
    config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  } catch (error) {
    tellUser(`${CONFIG} is not valid JSON, tests were not run. ${error.message}`);
    return;
  }
  const command = config && config.testCommand;
  const cwd = path.resolve(root, (config && config.cwd) || '.');
  if (typeof command !== 'string' || !command.trim() || !isInside(root, cwd) || !fs.existsSync(cwd)) {
    tellUser(`${CONFIG} needs a "testCommand" and, if set, a "cwd" inside the project. Tests were not run.`);
    return;
  }
  const seconds = Math.min(Number(config.timeoutSeconds) || DEFAULT_TIMEOUT, MAX_TIMEOUT);

  const result = await runTests(command, cwd, seconds);

  if (result.timedOut) {
    fs.rmSync(marker, { force: true });
    tellUser(`"${command}" did not finish in ${seconds}s. The changes are NOT verified.`);
    return;
  }
  if (result.status === 0) {
    fs.rmSync(marker, { force: true });
    return;
  }
  if (input.stop_hook_active) {
    fs.rmSync(marker, { force: true });
    tellUser(`"${command}" is still failing (exit ${result.status}).`);
    return;
  }

  process.stderr.write(
    `quality-gate: "${command}" failed (exit ${result.status}).\n` +
      'Fix the cause, then finish. Do not delete, skip or weaken tests to make them pass.\n' +
      'If a failure is intentional (a test reproducing a bug you were told not to fix), ' +
      'was there before your changes, or comes from the environment (missing dependency, ' +
      'service not running), change nothing: tell the user and finish.\n\n' +
      result.output,
  );
  process.exitCode = 2;
}

main();
