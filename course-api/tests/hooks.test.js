// Tests for the subagent guard hooks in .claude/hooks/ and how the agents in
// .claude/agents/ wire them up. Each hook is run as a child process with the
// same JSON on stdin that Claude Code sends it.
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const projectRoot = path.join(__dirname, '..');
const hooksDir = path.join(projectRoot, '.claude', 'hooks');
const agentsDir = path.join(projectRoot, '.claude', 'agents');

// Contract: exit 0 = allow (stdout and stderr empty); exit 2 = block, with the
// reason on stderr. A "blocking for safety" reason is an internal error, any
// other exit 2 is a deny. Any other exit status fails the test.
function runHook(script, args, input, projectDir = projectRoot) {
  const res = spawnSync(process.execPath, [path.join(hooksDir, script), ...args], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
    encoding: 'utf8',
  });
  if (res.status === 0) {
    assert.equal(res.stdout, '', 'allow must print nothing to stdout');
    assert.equal(res.stderr, '', 'allow must print nothing to stderr');
    return { decision: 'allow', reason: '' };
  }
  assert.equal(res.status, 2, `unexpected exit ${res.status}: ${res.stderr}`);
  const isError = /^(bash-allowlist|write-guard): /.test(res.stderr) && res.stderr.includes('blocking for safety');
  return { decision: isError ? 'error' : 'deny', reason: res.stderr };
}

const bash = (command, profile = 'reviewer', agent = 'code-reviewer') =>
  runHook('bash-allowlist.js', [profile, agent], { tool_input: { command } });

describe('bash-allowlist.js', () => {
  for (const command of [
    'npm run lint',
    'npm test',
    'git diff',
    'git diff --staged',
    'git diff HEAD~1..HEAD -- routes/users.js',
    'git log --oneline -5',
    'git log -n 3',
    'git show HEAD:server.js',
    'git status --short',
  ]) {
    test(`reviewer may run: ${command}`, () => {
      assert.equal(bash(command).decision, 'allow');
    });
  }

  for (const command of [
    'git diff --output=server.js',
    'git diff --outp=server.js',
    'git log --output server.js',
    'git show --output=x HEAD',
    'git diff -o x',
    'git -c core.pager=sh diff',
    'git diff "--output=x"',
    'git push',
    'git push --dry-run',
    'npm test -- --test-reporter=spec',
    'npm run test:coverage',
    'FOO=1 npm test',
    'npm test && rm x',
    'npm test; rm x',
    'npm test\nrm x',
    'git diff > out.txt',
    'echo $(id)',
    'echo `id`',
    'rm -rf tests',
    'git diff ~/.ssh/id_rsa',
    '',
  ]) {
    test(`reviewer may not run: ${JSON.stringify(command)}`, () => {
      assert.equal(bash(command).decision, 'deny');
    });
  }

  for (const command of ['git diff /etc/hosts /dev/null', 'git show ../x', 'git diff routes/../../x', 'git diff ..']) {
    test(`reviewer may not use absolute paths or ".." segments: ${command}`, () => {
      assert.equal(bash(command).decision, 'deny');
    });
  }

  for (const command of ['git diff HEAD~1..HEAD', 'git log main..HEAD']) {
    test(`reviewer may still use a range: ${command}`, () => {
      assert.equal(bash(command).decision, 'allow');
    });
  }

  test('reviewer may not pass a flag after --', () => {
    assert.equal(bash('git diff -- --output=x').decision, 'deny');
  });

  test('extra spaces are allowed', () => {
    assert.equal(bash('  git  diff  --stat  ').decision, 'allow');
  });

  test('a tab is denied', () => {
    assert.equal(bash('git\tdiff').decision, 'deny');
  });

  test('test-writer may also run the coverage script', () => {
    assert.equal(bash('npm run test:coverage', 'test-writer', 'test-writer').decision, 'allow');
  });

  test('denial messages name the exact agent', () => {
    assert.match(bash('git push', 'reviewer', 'code-reviewer').reason, /^code-reviewer may only run/);
    assert.match(bash('git push', 'reviewer', 'code-reviewer-quick').reason, /^code-reviewer-quick may only run/);
    assert.match(bash('npm test && x', 'reviewer', 'code-reviewer-quick').reason, /^code-reviewer-quick: shell/);
    assert.match(bash('git push', 'test-writer', 'test-writer').reason, /^test-writer may only run/);
  });

  test('fails closed on invalid input', () => {
    assert.equal(runHook('bash-allowlist.js', ['reviewer', 'code-reviewer'], 'not json').decision, 'error');
  });

  test('fails closed on an unknown profile', () => {
    assert.equal(runHook('bash-allowlist.js', ['nope', 'x'], { tool_input: { command: 'npm test' } }).decision, 'error');
  });
});

describe('write-guard.js', () => {
  let tmp;
  const write = (file, allowedDir = 'tests', agent = 'test-writer') =>
    runHook('write-guard.js', [allowedDir, agent], { tool_input: { file_path: file } }, tmp);

  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'write-guard-'));
    fs.mkdirSync(path.join(tmp, 'tests'));
    fs.mkdirSync(path.join(tmp, 'routes'));
    fs.mkdirSync(path.join(tmp, '.claude', 'agent-memory', 'code-reviewer'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'tests', 'users.test.js'), '');
    fs.writeFileSync(path.join(tmp, 'server.js'), '');
    fs.symlinkSync(path.join(tmp, 'routes'), path.join(tmp, 'tests', 'escape'));
    fs.symlinkSync(path.join(tmp, 'missing-target'), path.join(tmp, 'tests', 'dangling'));
    fs.symlinkSync(path.join(tmp, 'server.js'), path.join(tmp, 'tests', 'link.js'));
  });
  after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('allows an existing file under tests/ (absolute path)', () => {
    assert.equal(write(path.join(tmp, 'tests', 'users.test.js')).decision, 'allow');
  });

  test('allows a new file under tests/ (relative path)', () => {
    assert.equal(write('tests/store.test.js').decision, 'allow');
  });

  for (const file of ['server.js', 'routes/users.js', 'tests/../server.js', 'tests', 'tests/', '/etc/passwd']) {
    test(`denies ${file}`, () => {
      const { decision, reason } = write(file);
      assert.equal(decision, 'deny');
      assert.match(reason, /^test-writer may only write files under tests\//);
    });
  }

  test('denies a write through a symlink that leaves tests/', () => {
    assert.equal(write('tests/escape/users.js').decision, 'deny');
  });

  test('denies a file symlink that points outside tests/', () => {
    assert.equal(write('tests/link.js').decision, 'deny');
  });

  test('blocks a write through a dangling symlink as an error', () => {
    assert.equal(write('tests/dangling').decision, 'error');
  });

  test('handles NotebookEdit input (notebook_path)', () => {
    const nb = (notebook_path) =>
      runHook('write-guard.js', ['tests', 'test-writer'], { tool_input: { notebook_path } }, tmp).decision;
    assert.equal(nb('tests/x.ipynb'), 'allow');
    assert.equal(nb('server.ipynb'), 'deny');
  });

  test('an allowed dir with a trailing slash works like one without', () => {
    assert.equal(write('tests/x.js', 'tests/').decision, 'allow');
    assert.equal(write('server.js', 'tests/').decision, 'deny');
  });

  test('denies when no file path is given', () => {
    assert.equal(runHook('write-guard.js', ['tests', 'test-writer'], { tool_input: {} }, tmp).decision, 'deny');
  });

  test('fails closed on invalid input or a missing allowed-dir argument', () => {
    assert.equal(runHook('write-guard.js', ['tests', 'test-writer'], 'not json', tmp).decision, 'error');
    assert.equal(runHook('write-guard.js', [], { tool_input: { file_path: 'tests/x.js' } }, tmp).decision, 'error');
  });

  test('code-reviewer may write only to its memory folder', () => {
    const mem = '.claude/agent-memory/code-reviewer';
    assert.equal(write(`${mem}/MEMORY.md`, mem, 'code-reviewer').decision, 'allow');
    assert.equal(write('.claude/agent-memory/other/x.md', mem, 'code-reviewer').decision, 'deny');
    assert.equal(write('server.js', mem, 'code-reviewer').decision, 'deny');
  });
});

describe('agent hook wiring', () => {
  const agents = fs.readdirSync(agentsDir).filter((f) => f.endsWith('.md'));
  const frontmatter = (file) => fs.readFileSync(path.join(agentsDir, file), 'utf8').split('---')[1];

  // Parses each hook command into { script, args } (the frontmatter holds the YAML-escaped form).
  const hookCalls = (file) =>
    [...frontmatter(file).matchAll(/command: "(.*)"$/gm)].map((m) => {
      const parsed = m[1].match(/\.claude\/hooks\/([\w-]+\.js)\\"\s+(.*?)\s*\|\| exit 2$/);
      assert.ok(parsed, `cannot parse hook command: ${m[1]}`);
      return { script: parsed[1], args: parsed[2] };
    });
  const argsFor = (file, script) => hookCalls(file).filter((c) => c.script === script).map((c) => c.args);

  const expected = {
    'code-reviewer.md': {
      bash: 'reviewer code-reviewer',
      write: '.claude/agent-memory/code-reviewer code-reviewer',
    },
    'code-reviewer-quick.md': { bash: 'reviewer code-reviewer-quick', write: null },
    'test-writer.md': { bash: 'test-writer test-writer', write: 'tests test-writer' },
  };

  for (const [file, want] of Object.entries(expected)) {
    test(`${file}: passes the expected arguments to its hooks`, () => {
      assert.deepEqual(argsFor(file, 'bash-allowlist.js'), [want.bash]);
      assert.deepEqual(argsFor(file, 'write-guard.js'), want.write ? [want.write] : []);
    });
  }

  for (const file of agents) {
    test(`${file}: every hook command fails closed and points at an existing script`, () => {
      const commands = [...frontmatter(file).matchAll(/command: "(.*)"$/gm)].map((m) => m[1]);
      for (const command of commands) {
        assert.match(command, /\|\| exit 2$/, `missing "|| exit 2": ${command}`);
        const script = command.match(/\.claude\/hooks\/([\w-]+\.js)/);
        assert.ok(script && fs.existsSync(path.join(hooksDir, script[1])), `missing script: ${command}`);
      }
    });

    test(`${file}: an agent with Bash or memory has the matching guard`, () => {
      const fm = frontmatter(file);
      if (/^tools:.*\bBash\b/m.test(fm)) assert.match(fm, /matcher: "Bash"/);
      if (/^memory:/m.test(fm) || /^tools:.*\b(Edit|Write)\b/m.test(fm)) {
        assert.match(fm, /matcher: "Edit\|Write\|NotebookEdit"/);
      }
    });
  }
});
