# quality-gate

A Claude Code plugin for the moment before you commit or merge. It looks for bugs and reviews your changes at the same time, then writes tests to prove which bugs are real.

It works on any repository. `course-api/` is the sample project it was developed against.

## Install

```
/plugin marketplace add AlucardYagamiGame/claude-multi-agent-workflow
/plugin install quality-gate@quality-gate-marketplace
```

To try it from a local clone without installing:

```
claude --plugin-dir /path/to/claude-multi-agent-workflow
```

## Use

| Command | What it does |
|---|---|
| `/quality-gate:check` | Checks your uncommitted changes (or the current branch if there are none) |
| `/quality-gate:check src/payments` | Checks a path |
| `/quality-gate:check main...HEAD` | Checks a git range |
| `/quality-gate:test src/cart.js` | Writes and runs tests for a file or feature |

`check` never edits source code. It adds tests, reports what it found, and asks what to fix. A confirmed bug leaves a failing test behind, so the suite stays red until you fix the bug or remove the test.

## What is inside

| Component | Role | Tools | Model |
|---|---|---|---|
| `bug-hunter` agent | Defects: bad input, crashes, races, security | Read, Grep, Glob | opus |
| `code-reviewer` agent | Conventions, consistency, missing tests, stale docs | Read, Grep, Glob | sonnet |
| `test-writer` agent | Reproduces bugs and adds coverage | Read, Grep, Glob, Write, Edit, Bash, PowerShell | sonnet |
| `test-standards` skill | What makes a test worth keeping | | |
| lint hook | Runs your ESLint on each JS/TS file Claude edits and returns errors to Claude | | |
| test hook | Runs your tests before Claude finishes, and sends it back if they fail (opt-in) | | |

## Turn on the test hook

It is off until a project has `.claude/quality-gate.json`:

```json
{ "testCommand": "npm test" }
```

| Key | Meaning | Default |
|---|---|---|
| `testCommand` | Any shell command that exits non-zero on failure: `npm test`, `pytest -q`, `go test ./...` | required |
| `cwd` | Folder to run it in, relative to the project root | project root |
| `timeoutSeconds` | Stop the run after this long (at most 570) | 120 |

In this repository, use `{ "testCommand": "npm test", "cwd": "course-api" }`.

How it behaves:

- Tests run only after Claude has edited a non-documentation file with `Edit` or `Write`. Answering a question does not run them, and neither do changes made through shell commands.
- On failure Claude gets the output and one chance to fix it. If the tests still fail, you see a warning and Claude stops, so it cannot loop.
- A run that times out is reported as not verified.
- The command runs **without a permission prompt**. Review `.claude/quality-gate.json` in a repository you did not write, and point it at fast tests that never touch real data.

## Requirements and limits

- Node.js on `PATH` (for the hooks).
- The lint hook only covers JavaScript and TypeScript, and only when the project has ESLint installed and configured. Otherwise it does nothing. The commands and agents are not tied to a language.
- The hook and `test-writer` run your project's ESLint config and tests. Use the plugin on code you trust.
- `test-writer` is told to change test files only. That is an instruction, not a sandbox: look at `git diff` before committing.
- A full `check` runs three subagents, one on Opus. To spend less, change `model` in `agents/bug-hunter.md` to `sonnet`.
