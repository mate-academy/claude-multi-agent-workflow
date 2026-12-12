# Notes

## What the plugin does

`code-quality` reviews code, writes tests for what the review finds and lints JavaScript files as Claude edits them.

- `/code-quality:quality-check [path]`: the workflow command
- `code-reviewer` and `test-writer`: the two subagents
- `project-conventions`: a skill with conventions for routes, validation, errors and tests
- a hook that runs the project's ESLint after `Write` or `Edit` (needs Node and ESLint in the project)

## Install

In Claude Code:

```
/plugin marketplace add Walther-DB/claude-multi-agent-workflow
/plugin install code-quality@walther-db-plugins
```

## A scoping decision

`code-reviewer` gets only `Read`, `Grep` and `Glob`. A review should report problems without changing the code being reviewed, and leaving out `Write`, `Edit` and `Bash` enforces that through the tool list rather than the prompt. It also makes it safe to run two reviewers at once.

`test-writer` needs `Write`, `Edit` and `Bash` to create and run tests. Its "only edit test files" limit is an instruction in its prompt, not something the tool list enforces.

## An orchestration decision

The correctness review and the conventions review run in parallel: both only read the code, and neither needs the other's result. The test writer runs after both, because the merged findings are its input. Running it earlier would mean testing without knowing what the review found.
