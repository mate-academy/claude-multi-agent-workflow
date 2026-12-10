# NOTES

## What the plugin does and how to install it

`api-quality` checks the Express API in `course-api/` against its own conventions (`course-api/CLAUDE.md`), runs its tests and lint, and fixes what it finds. It bundles three subagents, a workflow command `/api-quality:ship-check`, a skill `api-conventions` that holds the project rules, and a hook that lints each `.js` file under `course-api/` after Claude edits it.

Install from the marketplace in this repo:

```
/plugin marketplace add targanich/claude-multi-agent-workflow
/plugin install api-quality@course-marketplace
```

Before the lint hook and the test runs can work, install the API's dependencies once: `cd course-api && npm install`. The hook skips quietly if they are missing.

## Scoping decision: the reviewer cannot write, the fixer can

`api-reviewer` has only `Read, Grep, Glob` and runs on `sonnet`. Its job is to judge code against the conventions, which needs real reasoning, so it gets a stronger model. It gets no `Edit`, `Write` or `Bash`, so an audit cannot change the code it is auditing. A review that edits files is hard to trust: you cannot tell whether a finding came from the original code or from a change made during the review.

`api-fixer` is the only agent that gets `Edit` and `Write`. It also gets `Bash`, because it has to run `npm test` and `npm run lint` to prove a fix works. It runs on `sonnet` too, since its edits must be exact but the problems it fixes are small and well defined. Limiting writes to one agent means every change to the code can be traced to one place.

`test-runner` has `Bash, Read` and runs on `haiku`. Running `npm test` and reading its output is a mechanical task, so the cheapest model is enough. It has no write tools, so a failing test cannot lead it to "fix" the test instead of reporting it.

## Orchestration decision: parallel first, then sequential

`/api-quality:ship-check` runs in three steps:

1. **In parallel:** `api-reviewer` reads the code, and `test-runner` runs the tests and lint. Neither needs the other's output, and both only read, so running them together saves time and cannot cause conflicts.
2. **After step 1:** `api-fixer` runs. It needs the reviewer's findings and the test failures to know what to change, so it must wait for both.
3. **After step 2:** `test-runner` runs again. This check tests the code that step 2 changed, so it cannot run earlier.

If the fixer ran in parallel with the reviewer, it would fix code while the reviewer was still reading it, and the reviewer's findings could describe code that no longer exists. Keeping the fixer after both reads prevents that.
