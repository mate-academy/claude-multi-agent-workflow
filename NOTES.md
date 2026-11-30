# Notes

## What the plugin does

`quality-gate` reviews a project, finds untested behavior, writes the missing tests and runs them. A hook lints every JavaScript file Claude edits, and a skill holds the review checklist.

## Install

```
/plugin marketplace add wzfxc/claude-multi-agent-workflow
/plugin install quality-gate@quality-gate
```

Restart or run `/reload-plugins`, then run `/quality-gate:check course-api`.

## One scoping decision: the test writer has no Bash

`test-writer` gets `Read, Grep, Glob, Write, Edit` and nothing else. It needs to read the code and create test files, but it does not need to run commands. Without Bash it cannot install packages, change git state or run arbitrary scripts. The main session runs `npm test` and `npm run lint` instead, where the command is visible and permission-checked, and sends failures back to the writer at most once. The "tests only" limit is an instruction, not a technical one, so review the diff after a run.

The two analysts are read-only for a stronger reason: their job is to report, and a reviewer that can edit may fix things silently instead. `code-reviewer` runs on sonnet because judging bugs takes reasoning. `test-gap-analyzer` runs on haiku because matching branches to tests is mechanical.

## One orchestration decision: parallel first, then sequential

The review and the gap analysis run in parallel. Both only read, neither uses the other's output, and running them together saves time.

Test writing waits for both. The writer needs the gap report to know what is missing and the review to know which behavior is wrong. A subagent cannot see another subagent's context, so the command pastes both reports into its prompt. Running the tests comes last because it only means something after the files are written.
