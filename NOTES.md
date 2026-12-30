# qa-kit notes

## What it does and how to install

`qa-kit` is a code-quality plugin. The `/qa-kit:qa-check` command audits a project for missing tests and reviews its code at the same time, then writes the missing tests. A skill (`api-test-conventions`) tells the agents what a good test looks like, and a PostToolUse hook runs ESLint on every JavaScript file Claude writes or edits.

Install it from this repository:

```
/plugin marketplace add mate-academy/claude-multi-agent-workflow
/plugin install qa-kit@qa-kit-marketplace
```

To try it without installing, run `claude --plugin-dir .` from the repo root, open `course-api/`, and run `/qa-kit:qa-check`.

## Scoping decision

`test-auditor` and `code-reviewer` only get `Read, Grep, Glob`, so neither can change the code it is judging. Only `test-writer` gets `Write, Edit, Bash`, because it has to create test files and run the suite. Its prompt also limits it to test files. The auditor runs on `haiku` because finding which routes lack tests is mostly searching and matching. The reviewer and writer run on `sonnet` because judging correctness and writing working tests take more reasoning.

## Orchestration decision

The auditor and the reviewer run in parallel because they read the same code and neither needs the other's output, so running them together saves a full round trip. The writer runs after both because it needs the auditor's gap list, and the reviewer's findings can point it at bugs worth pinning down with a test. Starting it earlier would make it guess what to write.
