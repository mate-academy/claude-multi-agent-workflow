# code-quality

A Claude Code plugin that packages a multi-agent code quality workflow.

## What it does

- **`/quality-check`** — one command that orchestrates two scoped subagents:
  - a read-only **code reviewer** and an **API tester** run in parallel (independent work);
  - a dependent **fix applier** step that edits code only after both earlier results are in.
- A **skill** with a review checklist grounded in this project's conventions.
- A **hook** that lints changed JavaScript files after edits.

## Components

| Path        | What it is                                                    |
| ----------- | ------------------------------------------------------------- |
| `agents/`   | Two scoped subagents (reviewer = read-only; fixer = can edit) |
| `commands/` | The `/quality-check` workflow command                         |
| `skills/`   | Review checklist skill                                        |
| `hooks/`    | PostToolUse lint hook + bundled script                        |

## Status

Work in progress — built for the "Ship your workflow as a plugin" course project, tested against `course-api/`.
