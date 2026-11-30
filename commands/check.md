---
description: Review code and find test gaps in parallel, write the missing tests, then run tests and lint
argument-hint: "[project-dir]"
disable-model-invocation: true
allowed-tools: Agent, Read, Grep, Glob, Bash(npm *), PowerShell(npm *)
---

Run the quality gate on a project. Requested directory: $ARGUMENTS

## 1. Find the target
Use the requested directory. If none was given, use the directory whose `package.json` has a `test` script, and ask if there is more than one. If the project has dependencies but no `node_modules`, tell the user to run `npm install` there and stop.

## 2. Analyze in parallel
In a single message, launch both subagents so they run at the same time. Give each the target directory.
- `quality-gate:code-reviewer`: review the source code.
- `quality-gate:test-gap-analyzer`: report what the tests do not cover.

They are independent: both only read, and neither needs the other's result.

## 3. Write tests (depends on step 2)
Wait until **both** reports have arrived. Do not start this step with only one. Then launch `quality-gate:test-writer` with the target directory and both reports pasted in full, because it cannot see them otherwise. Wait for it to finish.

## 4. Verify (depends on step 3)
Run `npm --prefix <dir> test`. If `package.json` has a `lint` script, also run `npm --prefix <dir> run lint`. Run each as its own command, with no `cd`, `;`, `&&` or `echo` around it, so it matches the allowed tools. If a new test is broken, send the output to `quality-gate:test-writer` once, then run the checks again. Do not retry further.

## 5. Report
- Review findings by severity.
- Tests added.
- Bugs recorded as `todo` tests.
- Test and lint results, as actually printed.
- Suggested next actions.

Do not fix source code. Leave that decision to the user.
