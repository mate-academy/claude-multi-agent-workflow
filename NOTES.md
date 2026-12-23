# Notes

## What the plugin does

`smelly` is a code-quality plugin. Its main piece is `/smelly:quality [folder]`, a workflow that runs three scoped subagents on a codebase:

1. `smell-reviewer` reviews the code for bugs, smells and broken project conventions.
2. `coverage-scout` maps what the code promises against what the tests check.
3. `test-writer` writes tests for the gaps and suspected bugs, runs them, and marks real bugs as `todo` tests.

At the end, Claude combines the results into one report. The plugin also adds a skill, `smelly:api-test-style`, that describes how tests in the course API should look. A PostToolUse hook lints every `.js` file Claude edits and sends ESLint errors back so they get fixed straight away. That includes files the test-writer edits.

## How to install

```
/plugin marketplace add Coxy19/claude-multi-agent-workflow
/plugin install smelly@smelly-tools
```

Or, in one step: `/plugin install smelly --marketplace Coxy19/claude-multi-agent-workflow`.

To try it from a clone without installing, run `claude --plugin-dir .` from the repo root. Run `npm install` in `course-api/` first so the tests and the lint hook have their dependencies.

## Scoping decision: what each subagent may do

**`coverage-scout` runs on `haiku` and can only read and search (`Read, Grep, Glob`).** Its job is mechanical: list each route and response, then check which tests mention them. That's matching, not judgement, so the smallest, fastest model is enough. Read-only tools mean it can't change anything while it looks.

**`smell-reviewer` gets the same read-only tools but runs on `sonnet`.** Finding real bugs needs more reasoning, such as spotting that `Number("1.0")` finds user 1 or that PUT accepts `null`. Haiku tends to miss those or report false positives. It still can't edit, because a reviewer that "fixes" things as it goes makes its own report impossible to trust.

**`test-writer` is the only agent that can change files, and its shell access is limited to `Bash(node --test:*)`.** It needs Write and Edit to add tests and `node --test` to run them, and nothing more. It can't run `npm install`, use git, or run arbitrary commands. Its prompt also restricts it to the `tests/` folder so it can't "fix" application code to make a test pass. In testing, it once tried to write files with `cd … && cat > file` in Bash, and Claude Code refused it. That's why its prompt now says to use Write and Edit for files and to run only the exact `node --test` form.

## Orchestration decision: what runs in parallel and what waits

**Step 1 runs the reviewer and the scout in parallel** because neither needs the other's output. Both only read the same folder, so running them together can't cause a conflict. It also roughly halves the wait, since each one takes about as long as the other.

**Step 2, the test-writer, waits for both** because its input is their combined output. It needs the scout's gap list to know what's untested, and the reviewer's `testable: yes` findings to know which suspected bugs to prove. Starting it early would mean writing tests without knowing what to test. It would also risk writing tests that duplicate each other, which the command avoids by de-duplicating the two lists first.

**Step 3, the report, waits for the test-writer** so it can mark which of the reviewer's findings a test actually confirmed. Without that, every finding is just an opinion.

## Testing notes

- The workflow ran the agents in the intended order. The reviewer and scout were started in the same message, so they ran in parallel, and the test-writer started only after both had finished.
- The lint hook was tested directly. A file with an undefined variable exits with code 2 and ESLint's report; a clean file exits with code 0.
- Installed from the marketplace and run on `course-api`, the test-writer added 26 tests, giving 31 in all: 17 pass and 14 are `todo` tests for real bugs. The bugs include unknown routes and malformed JSON returning HTML instead of the `{ "error": ... }` shape, PUT accepting `null` names, and `/users/abc` returning 404 instead of 400. Lint stayed clean. I didn't commit these generated tests, so `course-api` stays as provided.
- **Approvals:** a subagent's `tools` line limits what it *can* use, but it doesn't pre-approve anything. The first time the test-writer runs `node --test`, Claude Code asks you to approve it. To skip that, add `"Bash(node --test:*)"` to `permissions.allow` in your project's `.claude/settings.json`. A plugin can't grant itself permissions.
- **`--plugin-dir` vs installed:** when the plugin was loaded with `claude -p --plugin-dir .`, the test-writer's file edits were refused as "sensitive", even with `acceptEdits`. The same agent could write once the plugin was installed from the marketplace, and also when it was copied into `.claude/agents/`.
