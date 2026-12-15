# NOTES

## What it does and how to install

`code-quality` is a Claude Code plugin that runs a multi-agent quality workflow on an Express API. The `/code-quality:quality-check` command launches a read-only `code-reviewer` and a `test-gap` analysis in parallel, then a `test-writer` step that writes tests for what they found. A skill (`api-conventions`) supplies API standards, and a PostToolUse hook lints every JS file Claude edits.

Install:

```
/plugin marketplace add viacheslav-kolesnyk/claude-multi-agent-workflow
/plugin install code-quality@code-quality-marketplace
```

Local testing: `claude --plugin-dir .` from the repo root, then `/quality-check course-api`.

## Scoping decision

`code-reviewer` only gets `Read, Grep, Glob` and runs on `opus`. A reviewer must never change the code it judges, so removing write tools enforces that structurally, and review is the hardest reasoning job, so it gets the strongest model. `test-writer` needs `Write, Edit, Bash` to create and run tests, but writing tests from clear findings is routine, so `sonnet` is enough and cheaper.

## Orchestration decision

The review and the test-gap scan run in parallel because both only read the code and neither needs the other's output, so running together saves time. Test writing runs afterwards, sequentially, because it needs the reviewer's findings and the gap list as input, and writing tests concurrently with analysis would duplicate work or miss reported bugs.
