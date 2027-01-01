# code-quality

A Claude Code plugin that reviews code, finds what the tests miss, and writes the missing tests.

## What's inside

| Piece | Name | What it does |
| --- | --- | --- |
| Command | `/code-quality:check [file or folder]` | Runs the whole workflow |
| Subagent | `code-quality:code-reviewer` | Finds bugs and broken conventions (read-only) |
| Subagent | `code-quality:test-gap-finder` | Lists behaviour that no test covers (read-only) |
| Subagent | `code-quality:test-writer` | Writes and runs the missing tests |
| Skill | `code-quality:api-test-checklist` | The cases an API route needs tests for |
| Hook | `PostToolUse` on `Edit` and `Write` | Runs the project's own ESLint with `--fix` on the edited file |

## How the workflow runs

1. `code-reviewer` and `test-gap-finder` run in parallel.
2. When both are done, `test-writer` turns their reports into tests.
3. Claude runs the tests and linter, then reports the result.

The workflow does not fix source code or commit anything.

## Install

In Claude Code:

```
/plugin marketplace add cheatlex/claude-multi-agent-workflow
/plugin install code-quality@cheatlex-plugins
```

Then start a new session and run `/code-quality:check` in your project.

## Try it locally

Requires Node.js. From the repo root:

```bash
cd course-api && npm install && cd ..
claude --plugin-dir .
```

Then run `/code-quality:check course-api` in Claude Code.

The hook only acts in projects that have ESLint installed with an `eslint.config.*` file.
