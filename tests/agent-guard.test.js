// Tests for the plugin's guard hook (scripts/agent-guard.js), how hooks.json
// wires it, and that every agent in agents/ has a policy.
// Run from the repo root: node --test tests/
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const pluginRoot = path.join(__dirname, '..');
const guard = path.join(pluginRoot, 'scripts', 'agent-guard.js');
const { POLICIES, PLUGIN } = require(guard);

// Hardcoded absolute paths: Unix home/system paths, and Windows drive paths
// with one backslash (C:\Users\...) or the JSON-escaped two (C:\\Users).
const ABSOLUTE_PATH = /["'`\s(](\/(Users|home|root|var|etc|opt|private|tmp)\/)|[A-Za-z]:\\/;

const REVIEWER = `${PLUGIN}:code-reviewer`;
const QUICK = `${PLUGIN}:code-reviewer-quick`;
const WRITER = `${PLUGIN}:test-writer`;

// Contract: exit 0 with no output = allow; exit 2 = block, where a stderr
// starting "agent-guard: ... blocking for safety" is an internal error and
// anything else is a deny reason.
function classify(res) {
  if (res.status === 0) {
    assert.equal(res.stdout, '', 'an allow must print nothing on stdout');
    assert.equal(res.stderr, '', 'an allow must print nothing on stderr');
    return { decision: 'allow', reason: '' };
  }
  assert.equal(res.status, 2, `unexpected exit ${res.status}: ${res.stderr}`);
  const isError = res.stderr.startsWith('agent-guard: ') && res.stderr.includes('blocking for safety');
  return { decision: isError ? 'error' : 'deny', reason: res.stderr.trim() };
}

function runGuard(input, projectDir = pluginRoot) {
  return classify(
    spawnSync(process.execPath, [guard], {
      input: typeof input === 'string' ? input : JSON.stringify(input),
      env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
      encoding: 'utf8',
    }),
  );
}

const bash = (command, agentType = WRITER) =>
  runGuard({ agent_type: agentType, tool_name: 'Bash', tool_input: { command } });

describe('who the guard applies to', () => {
  test('the main session (no agent_type) is never limited', () => {
    assert.equal(runGuard({ tool_name: 'Bash', tool_input: { command: 'git push' } }).decision, 'allow');
    assert.equal(runGuard({ tool_name: 'Write', tool_input: { file_path: 'server.js' } }).decision, 'allow');
  });

  test("other plugins' agents and same-named project agents are not limited", () => {
    assert.equal(bash('git push', 'other-plugin:code-reviewer').decision, 'allow');
    assert.equal(bash('git push', 'code-reviewer').decision, 'allow');
  });

  test('fails closed on invalid input', () => {
    assert.equal(runGuard('not json').decision, 'error');
  });
});

describe('Bash rules', () => {
  for (const command of [
    'npm run lint',
    'npm test',
    'npm --prefix course-api test',
    'npm --prefix course-api run lint',
    'git diff',
    'git diff --staged',
    'git diff HEAD~1..HEAD -- course-api/routes/users.js',
    'git log --oneline -5',
    'git log -n 3',
    'git log main..HEAD',
    'git show HEAD:course-api/server.js',
    'git status --short',
    '  git  diff  --stat  ',
  ]) {
    test(`test-writer may run: ${JSON.stringify(command)}`, () => {
      assert.equal(bash(command).decision, 'allow');
    });
  }

  for (const command of [
    'git diff --output=server.js',
    'git diff --outp=server.js',
    'git log --output server.js',
    'git diff -- --output=x',
    'git diff -o x',
    'git -c core.pager=sh diff',
    'git diff "--output=x"',
    'git diff /etc/hosts /dev/null',
    'git show ../x',
    'git diff routes/../../x',
    'git diff ..',
    'git diff ~/.ssh/id_rsa',
    'git push',
    'npm test -- --test-reporter=spec',
    'npm run build',
    'npm --prefix ../other test',
    'npm --prefix /tmp test',
    'npm --prefix course-api run build',
    'npm --prefix',
    'FOO=1 npm test',
    'npm test && rm x',
    'npm test; rm x',
    'npm test\nrm x',
    'git\tdiff',
    'git diff > out.txt',
    'echo $(id)',
    'echo `id`',
    'rm -rf tests',
    '',
  ]) {
    test(`test-writer may not run: ${JSON.stringify(command)}`, () => {
      assert.equal(bash(command).decision, 'deny');
    });
  }

  test('test-writer may also run the coverage script, with or without --prefix', () => {
    assert.equal(bash('npm run test:coverage', WRITER).decision, 'allow');
    assert.equal(bash('npm --prefix course-api run test:coverage', WRITER).decision, 'allow');
  });

  for (const [agentType, name] of [[REVIEWER, 'code-reviewer'], [QUICK, 'code-reviewer-quick']]) {
    test(`${name} may not run any command, not even lint, tests or git diff`, () => {
      for (const command of ['npm test', 'npm run lint', 'git diff', 'ls']) {
        const { decision, reason } = bash(command, agentType);
        assert.equal(decision, 'deny');
        assert.match(reason, new RegExp(`^${name} may not run shell commands`));
      }
    });
  }

  test('deny reasons name the exact agent', () => {
    assert.match(bash('git push', WRITER).reason, /^test-writer may only run: .*test:coverage/);
    assert.match(bash('npm test && x', WRITER).reason, /^test-writer: shell/);
    assert.match(bash('git push', REVIEWER).reason, /^code-reviewer may not run/);
  });
});

describe('write rules', () => {
  let tmp;
  const write = (file, agentType = WRITER, field = 'file_path', tool = 'Write') =>
    runGuard({ agent_type: agentType, tool_name: tool, tool_input: { [field]: file } }, tmp);

  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-guard-'));
    for (const d of ['course-api/tests', 'course-api/routes', 'test', 'src/__tests__']) {
      fs.mkdirSync(path.join(tmp, d), { recursive: true });
    }
    fs.writeFileSync(path.join(tmp, 'course-api', 'tests', 'users.test.js'), '');
    fs.writeFileSync(path.join(tmp, 'course-api', 'server.js'), '');
    fs.symlinkSync(path.join(tmp, 'course-api', 'routes'), path.join(tmp, 'course-api', 'tests', 'escape'));
    fs.symlinkSync(path.join(tmp, 'course-api', 'server.js'), path.join(tmp, 'course-api', 'tests', 'link.js'));
    fs.symlinkSync(path.join(tmp, 'missing-target'), path.join(tmp, 'course-api', 'tests', 'dangling'));
  });
  after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  for (const file of [
    'course-api/tests/users.test.js',
    'course-api/tests/store.test.js',
    'course-api/tests/nested/deep.test.js',
    'test/a.test.js',
    'src/__tests__/b.test.js',
  ]) {
    test(`test-writer may write ${file}`, () => {
      assert.equal(write(file).decision, 'allow');
    });
  }

  test('test-writer may write with an absolute path inside the project', () => {
    assert.equal(write(path.join(tmp, 'course-api', 'tests', 'users.test.js'), WRITER, 'file_path', 'Edit').decision, 'allow');
  });

  for (const file of [
    'course-api/server.js',
    'course-api/routes/users.js',
    'course-api/tests/../server.js',
    'course-api/tests',
    'tests',
    'testsuite/x.js',
    'x.test.js',
    '../outside/tests/x.js',
    '/etc/passwd',
  ]) {
    test(`test-writer may not write ${file}`, () => {
      const { decision, reason } = write(file);
      assert.equal(decision, 'deny');
      assert.match(reason, /^test-writer may only write test files/);
    });
  }

  test('a directory symlink out of tests/ is denied', () => {
    assert.equal(write('course-api/tests/escape/users.js').decision, 'deny');
  });

  test('a file symlink to production code is denied', () => {
    assert.equal(write('course-api/tests/link.js').decision, 'deny');
  });

  test('a dangling symlink is an error (blocked)', () => {
    assert.equal(write('course-api/tests/dangling').decision, 'error');
  });

  test('NotebookEdit paths are checked too', () => {
    assert.equal(write('course-api/tests/x.ipynb', WRITER, 'notebook_path', 'NotebookEdit').decision, 'allow');
    assert.equal(write('course-api/server.ipynb', WRITER, 'notebook_path', 'NotebookEdit').decision, 'deny');
  });

  test('a write with no path is denied', () => {
    assert.equal(runGuard({ agent_type: WRITER, tool_name: 'Write', tool_input: {} }, tmp).decision, 'deny');
  });

  for (const [agentType, name] of [[REVIEWER, 'code-reviewer'], [QUICK, 'code-reviewer-quick']]) {
    test(`${name} may not write anything, including test files and memory folders`, () => {
      for (const file of ['course-api/tests/x.test.js', 'course-api/server.js', `.claude/agent-memory/${name}/MEMORY.md`]) {
        const { decision, reason } = write(file, agentType);
        assert.equal(decision, 'deny');
        assert.match(reason, new RegExp(`^${name} may not write files`));
      }
    });
  }
});

describe('plugin wiring', () => {
  const hooksJson = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'hooks', 'hooks.json'), 'utf8'));
  const agentFiles = fs.readdirSync(path.join(pluginRoot, 'agents')).filter((f) => f.endsWith('.md'));
  const frontmatter = (f) => fs.readFileSync(path.join(pluginRoot, 'agents', f), 'utf8').split('---')[1];
  const field = (fm, key) => (fm.match(new RegExp(`^${key}:\\s*(.*)$`, 'm')) || [])[1];

  test('plugin name in plugin.json matches the guard', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8'));
    assert.equal(manifest.name, PLUGIN);
  });

  test('hooks.json sends Bash and every file-writing tool to the guard, failing closed', () => {
    const entries = hooksJson.hooks.PreToolUse;
    const covered = entries.flatMap((e) => e.matcher.split('|'));
    for (const tool of ['Bash', 'Edit', 'Write', 'NotebookEdit']) assert.ok(covered.includes(tool), `${tool} not guarded`);
    for (const e of entries) {
      for (const h of e.hooks) {
        assert.equal(h.command, 'node "${CLAUDE_PLUGIN_ROOT}/scripts/agent-guard.js" || exit 2');
      }
    }
  });

  test('every bundled script a hook runs is referenced via ${CLAUDE_PLUGIN_ROOT} and exists', () => {
    for (const e of hooksJson.hooks.PreToolUse) {
      for (const h of e.hooks) {
        const scripts = [...h.command.matchAll(/(\S*\/scripts\/[\w.-]+)/g)].map((m) => m[1].replace(/^"/, ''));
        assert.ok(scripts.length > 0, `no bundled script in: ${h.command}`);
        for (const s of scripts) {
          assert.ok(s.startsWith('${CLAUDE_PLUGIN_ROOT}/'), `not via \${CLAUDE_PLUGIN_ROOT}: ${s}`);
          assert.ok(fs.existsSync(path.join(pluginRoot, s.replace('${CLAUDE_PLUGIN_ROOT}/', ''))), `missing: ${s}`);
        }
      }
    }
  });

  test('no shipped plugin file hardcodes an absolute path', () => {
    const shipped = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(path.join(pluginRoot, dir), { withFileTypes: true })) {
        const rel = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(rel);
        else shipped.push(rel);
      }
    };
    for (const dir of ['.claude-plugin', 'agents', 'commands', 'hooks', 'scripts', 'skills']) walk(dir);
    for (const rel of shipped) {
      assert.doesNotMatch(fs.readFileSync(path.join(pluginRoot, rel), 'utf8'), ABSOLUTE_PATH, `hardcoded path in ${rel}`);
    }
  });

  test('the absolute-path pattern catches Unix and Windows paths, escaped or not', () => {
    for (const s of [
      '"/Users/mike/x.js"',
      ' /home/mike/x.js',
      'C:\\Users\\mike\\x.js',
      'run D:\\tools\\a.cmd',
      '"C:\\\\Users\\\\x"',
    ]) {
      assert.match(s, ABSOLUTE_PATH, s);
    }
    for (const s of ['${CLAUDE_PLUGIN_ROOT}/scripts/agent-guard.js', 'https://example.com', 'a:/b', 'tests/x.js']) {
      assert.doesNotMatch(s, ABSOLUTE_PATH, s);
    }
  });

  test('marketplace.json lists this plugin by the plugin.json name, from the repo root', () => {
    const read = (f) => JSON.parse(fs.readFileSync(path.join(pluginRoot, '.claude-plugin', f), 'utf8'));
    const manifest = read('plugin.json');
    const entry = read('marketplace.json').plugins.find((p) => p.name === manifest.name);
    assert.ok(entry, 'plugin not listed');
    assert.equal(entry.source, './');
    assert.ok(entry.description);
    if (entry.version) assert.equal(entry.version, manifest.version);
  });

  test('the hooks.json command works as written and fails closed when node is missing', () => {
    const { command } = hooksJson.hooks.PreToolUse[0].hooks[0];
    const env = { ...process.env, CLAUDE_PLUGIN_ROOT: pluginRoot, CLAUDE_PROJECT_DIR: pluginRoot };
    const input = JSON.stringify({ agent_type: WRITER, tool_name: 'Bash', tool_input: { command: 'git push' } });
    assert.equal(classify(spawnSync('/bin/sh', ['-c', command], { input, env, encoding: 'utf8' })).decision, 'deny');
    const noNode = spawnSync('/bin/sh', ['-c', command], { input, env: { ...env, PATH: '/nonexistent' }, encoding: 'utf8' });
    assert.equal(noNode.status, 2);
  });

  test('every agent has a policy, and every policy has an agent', () => {
    const names = agentFiles.map((f) => `${PLUGIN}:${field(frontmatter(f), 'name')}`).sort();
    assert.deepEqual(names, Object.keys(POLICIES).sort());
  });

  for (const f of agentFiles) {
    test(`${f}: its policy matches its tools`, () => {
      const fm = frontmatter(f);
      const tools = field(fm, 'tools').split(',').map((t) => t.trim());
      const policy = POLICIES[`${PLUGIN}:${field(fm, 'name')}`];
      // Plugin agents ignore frontmatter hooks; a hooks: key here would only mislead.
      assert.doesNotMatch(fm, /^hooks:/m);
      if (tools.includes('Bash')) assert.ok(policy.bash, 'has Bash but no Bash profile');
      else assert.equal(policy.bash, null);
      if (tools.includes('Write') || tools.includes('Edit')) assert.equal(policy.write, 'tests');
      else assert.equal(policy.write, null);
    });
  }

  test('the expected agents get the expected rules (catches swapped policies)', () => {
    assert.deepEqual(POLICIES[REVIEWER], { bash: null, write: null });
    assert.deepEqual(POLICIES[QUICK], { bash: null, write: null });
    assert.deepEqual(POLICIES[WRITER], { bash: 'test-writer', write: 'tests' });
  });

  test('every reviewer is strictly read-only: Read/Grep/Glob only, and no memory (which would add Edit/Write)', () => {
    const reviewers = agentFiles.filter((f) => /reviewer/.test(field(frontmatter(f), 'name')));
    assert.ok(reviewers.length >= 2, 'expected code-reviewer and code-reviewer-quick');
    for (const f of reviewers) {
      const fm = frontmatter(f);
      const tools = field(fm, 'tools').split(',').map((t) => t.trim());
      assert.ok(tools.every((t) => ['Read', 'Grep', 'Glob'].includes(t)), `${f} has tools beyond read-and-search: ${tools}`);
      assert.equal(field(fm, 'memory'), undefined, `${f} has memory, which grants Edit/Write`);
    }
  });

  test('at least one agent is read-only (Read/Grep/Glob only)', () => {
    const readOnly = agentFiles.filter((f) =>
      field(frontmatter(f), 'tools').split(',').every((t) => ['Read', 'Grep', 'Glob'].includes(t.trim())),
    );
    assert.ok(readOnly.length >= 1);
  });
});
