# qa-kit notes

## What it does
`qa-kit` is a Claude Code plugin for quality checks. It reviews a project for
bugs and missing tests, writes tests for the confirmed gaps, and runs them.
It reports application bugs but does not fix them.

It contains:

- `code-reviewer` and `test-writer` subagents
- the `/qa-kit:qa` workflow command
- the `qa-checklist` skill
- a PostToolUse hook that runs `npm run lint` in `course-api/` after Claude
  edits or writes a file (it does nothing if `course-api/package.json` is absent)

## Install
In a Claude Code session, run:

    /plugin marketplace add amitphadtare-labs/claude-multi-agent-workflow#feature/qa-kit-plugin
    /plugin install qa-kit@amitphadtare-labs

The `#feature/qa-kit-plugin` suffix installs from that branch, because the
plugin has not yet been merged into the fork's default branch.

To use it on the included API:

1. Install the API's packages once: `cd course-api && npm install`
2. Start Claude Code from the repository root.
3. Run `/qa-kit:qa course-api`

## Scoping decision: the reviewer is read-only
`code-reviewer` gets only `Read`, `Grep` and `Glob`. Its job is to find and
report problems, so it needs to open and search files but not change them or
run commands. This also means the two reviews running side by side cannot
alter the code the other one is reading.

`test-writer` also gets `Edit` and `Write`, because it has to create tests. It
has no `Bash`, so it cannot run commands; the main session runs the tests. Its
"test files only" limit is an instruction in its prompt. The tool list does not
enforce it, so check the changed files after a run.

## Orchestration: parallel first, then in order
**In parallel:** one `code-reviewer` looks only for bugs and another looks only
for test gaps. Both read the same code and neither needs the other's result, so
running them together saves waiting time.

**Then in order**, because each step needs the one before it:

1. Wait for both reviews, then combine them and remove duplicates. This also
   marks tests whose expected result depends on an unfixed bug.
2. `test-writer` writes tests from that combined list. It is skipped if there
   are no confirmed gaps.
3. The main session runs the tests, after the files exist. A wrong test goes
   back to `test-writer` once. A failure caused by an application bug is
   reported, and the code is left unchanged.

## Demonstration run on course-api
These results come from a local demonstration run of `/qa-kit:qa course-api`.
The tests that run generated are not included in this submission, so
`course-api/` still has only its original tests.

That run had 31 tests (the original ones plus the generated ones): 27 passed,
4 failed, 0 skipped. The API test suite did not pass. The four failures come
from known application bugs that have not been fixed:

- `PUT /users/:id` accepts an empty name (1 test).
- `PUT /users/:id` accepts a `null` email (1 test).
- Malformed JSON sent to `POST /users` does not get the project's JSON error
  response (1 test).
- Malformed JSON sent to `PUT /users/:id` does not get it either (1 test).
