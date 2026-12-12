# code-quality

A Claude Code plugin that reviews code, writes tests and keeps it lint-clean with a multi-agent workflow.

## Install

```
/plugin marketplace add Walther-DB/claude-multi-agent-workflow
/plugin install code-quality@walther-db-plugins
```

See [NOTES.md](NOTES.md) for the design decisions.

## Components

| Folder | Component | Purpose |
|---|---|---|
| `agents/` | Read-only reviewer, test writer | Scoped subagents |
| `commands/` | `/code-quality:quality-check [path]` | Two reviews in parallel, then tests for the findings |
| `skills/` | `project-conventions` | Guidance for reviewing and writing code |
| `hooks/` | Lint after `Write` or `Edit` | Lints files after they are edited |

## Try it locally

From the repo root:

```bash
(cd course-api && npm install)
claude --plugin-dir .
```

The course assignment is in [ASSIGNMENT.md](ASSIGNMENT.md).
