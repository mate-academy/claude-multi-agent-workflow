# NOTES — code-quality plugin

## What it does and how to install
The `code-quality` plugin adds a read-only API reviewer, a test-writing agent, a `/code-quality:quality` workflow command, an `api-conventions` skill, and a hook that syntax-checks every JavaScript file Claude writes or edits. It targets the `course-api/` Express app.

Install from GitHub (replace the placeholder with the repo path):

```
/plugin marketplace add <github-user>/<repo>
/plugin install code-quality@code-quality-marketplace
```

To try it from a checkout without installing: `claude --plugin-dir .` from the repo root.

## Scoping decision: why `api-reviewer` is read-only and `test-writer` is not
`api-reviewer` gets only `Read`, `Grep` and `Glob`. A review should never change code it is judging, so the tools make an accidental edit impossible. It runs on `sonnet` because spotting convention breaks means comparing several files against `CLAUDE.md`, which needs more judgment than a lookup. `test-writer` gets `Write`, `Edit` and `Bash` because its job is to add test files and run `npm test`, and it runs on `haiku` because the work follows a pattern that already exists in `users.test.js`.

## Orchestration decision: why the workflow runs in parallel, then in sequence
Step 1 runs the reviewer and the lint/test run at the same time, because neither needs the other's output and running them together saves time. Step 2 waits for the reviewer, because the test writer needs the list of untested behaviour that the reviewer produces. Running lint and tests in step 1 also means the report has a baseline before any new tests are written.
