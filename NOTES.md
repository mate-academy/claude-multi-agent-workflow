# Notes: the code-quality plugin

## What the plugin does

The `code-quality` plugin reviews code and writes the tests that the code is missing. Use one command to do both in one pass.

| Part | Type | Job |
|---|---|---|
| `/code-quality:quality` | Command | Runs the full workflow: review, baseline, tests, report. |
| `code-reviewer` | Subagent | Reads the code. Reports bugs, `CLAUDE.md` convention breaks and untested behaviour. Never edits files. |
| `test-writer` | Subagent | Writes tests for the untested behaviour, runs the suite and reports. Edits test files only. |
| `api-tests` | Skill | Conventions for Express API tests with `node:test` and `supertest`. |
| `scripts/format.js` | `PostToolUse` hook | Runs the project's ESLint with `--fix` on each file that Claude writes or edits. |

The command does not fix source code. It reports the findings and the tests that show each bug. You decide what to fix.

## Install

The repository is also a plugin marketplace. `.claude-plugin/marketplace.json` lists the plugin with `source: "./"`.

1. Add the marketplace:
   ```
   /plugin marketplace add Irene0709/claude-multi-agent-workflow
   ```
2. Install the plugin:
   ```
   /plugin install code-quality@claude-multi-agent-workflow
   ```
3. Run it on a folder, or with no argument to check uncommitted changes:
   ```
   /code-quality:quality course-api/
   ```

The target project needs a `CLAUDE.md` that gives the test and lint commands. The command reads them from there.

## Scoping decision: the reviewer is read-only and runs on Opus

`code-reviewer` gets only `Read`, `Grep` and `Glob`, and it uses `model: opus`.

**Why read-only.** A reviewer that can edit files can "fix" what it finds. Then nobody reviews the fix, and the report no longer describes the code that you have. The prompt says "never edit", but a prompt is a request. A tool list is a limit. Without `Write`, `Edit` or `Bash`, the reviewer cannot change a file, even by mistake.

**The cost of this decision.** Without `Bash`, the reviewer cannot run the tests. Its report says this: its findings come from reading the code only. The workflow accepts this cost. The main session runs the tests itself (Step 2B), and the test writer turns each reported bug into a test that fails. So the read-only reviewer suggests the bugs, and the tests confirm them.

**Why Opus.** The review is the step that needs the most judgement. It must trace inputs through the code and find edge cases. Examples from the `course-api` run: `Number('0x1')` returns user 1, and `PUT` stores `null`. A missed bug costs more than a slower review. `test-writer` uses `model: sonnet`, because its work has a clear specification: a list of behaviours to test, in an existing test style. It also needs `Write`, `Edit` and `Bash` to create and run tests. Its rule "test files only" is in the prompt, not in the tool list. That is a weaker limit. After a run, check `git status` to make sure that only test files changed.

## Parallel and sequential steps

The command runs a step in parallel only when it does not need another step's output.

| Step | Runs | Needs |
|---|---|---|
| 1. Find scope | First | Nothing |
| 2A. Review (`code-reviewer`) | In parallel with 2B | The scope |
| 2B. Baseline (`npm test`, `npm run lint`) | In parallel with 2A | The scope |
| 3. Write tests (`test-writer`) | After 2A **and** 2B | The reviewer's lists and the baseline |
| 4. Report | After 3 | All results |

**Why 2A and 2B run in parallel.** The reviewer reads code. It does not need the test results. The baseline runs the existing tests and does not need the review. Neither job changes files, so they cannot interfere. If they ran in sequence, the review would wait for the test run for no reason.

**Why Step 3 waits for both.** The test writer needs two inputs:

- **From 2A:** the "Untested behaviour" list and the findings tagged `bug`. Without them, the test writer does not know what to test.
- **From 2B:** the results from before any new tests. With these, the test writer can tell a new failure from an old one. In the first `course-api` run, the baseline was 5 passed and 0 failed. After the new tests, 11 tests failed. Because of the baseline, the report could say that all 11 failures were new and each one showed a source bug.

The baseline must also finish before the test writer adds files. If not, the baseline could include the new tests, and you would lose the "before" result.

**Why Step 4 is last.** The report combines the verdict, the findings and the test results from before and after. It cannot start until all of them exist.
