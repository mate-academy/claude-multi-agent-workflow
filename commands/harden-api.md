---
description: Review the API routes and find untested responses in parallel, then write the missing tests and run the suite.
argument-hint: "[route file or folder, default: every route]"
allowed-tools: Read, Grep, Glob, Agent, Bash(npm test), Bash(npm run lint), PowerShell(npm test), PowerShell(npm run lint)
---

Harden the API routes in: $ARGUMENTS

If nothing is named above, use every file in `routes/`. If there is no `routes/` folder here, look one level down. Name the files you picked before you start.

## Step 1: look, in parallel

Start both agents in the same message so they run at the same time. Give each one the list of files. Run every agent in this command in the foreground (`run_in_background: false`): the permission to run the tests in step 4 ends when this turn ends.

- `api-quality:route-reviewer`: finds the bugs in those routes.
- `api-quality:coverage-scout`: finds the responses no test covers.

Neither needs the other's answer. Wait until both are back.

## Step 2: decide

Go through the rows the scout marked `NONE` and sort them:

- **Write now**: the code already does what the docs say. A test will lock it in.
- **Hold**: the reviewer reported a bug on that same response. A test for the right behaviour would fail, and a test for today's behaviour would protect the bug.

If nothing is left to write, skip to step 4.

## Step 3: write, after step 2

Start `api-quality:test-writer` with the **write now** list only: endpoint, status and the request that triggers it. It depends on both reports, so never start it earlier.

## Step 4: check and report

Run `npm test`, then `npm run lint`, yourself: two separate calls, each command exactly as written here. The writer cannot run them. If `package.json` is one level down, use `npm --prefix <folder> test` and `npm --prefix <folder> run lint` instead; those ask the person for permission. If you have no shell either, say the tests were **not run**; do not hand this step to another agent.

Report in this order:

1. **Bugs found**, worst first, each with `file:line` and the request that triggers it. Do not fix them; ask whether to.
2. **Tests added**, and the real result of `npm test` and `npm run lint`. If something fails, show the output.
3. **On hold**: responses left without a test, and the bug each one is waiting for.
