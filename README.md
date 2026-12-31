# code-quality

A Claude Code plugin that runs a multi-agent code quality workflow on Node.js projects. It reviews the code and finds test gaps at the same time, then writes the missing tests and reports what it found.

## Install

In a Claude Code session:

```
/plugin marketplace add rodriguezbc/claude-multi-agent-workflow
/plugin install code-quality@rodriguezbc-plugins
```

If the commands do not show up straight away, run `/reload-plugins`.

## Use

```
/code-quality:quality-check path/to/project
```

Without a path, it checks the project in the current directory. It adds tests, but it never changes your source code. Bugs it finds are reported, and their tests are marked `todo` until you fix them.

## What's inside

| Piece | Name | What it does |
| --- | --- | --- |
| Command | `/code-quality:quality-check` | Runs the three subagents as a workflow |
| Subagent | `code-reviewer` | Finds bugs and validation problems (read-only) |
| Subagent | `test-gap-finder` | Lists behaviour that has no test (read-only) |
| Subagent | `test-writer` | Writes the missing tests and runs the suite |
| Skill | `express-route-checklist` | Checklist for adding or changing an Express route |
| Hook | `PostToolUse` on `Edit` and `Write` | Lints each JavaScript file Claude edits |

The hook uses the project's own ESLint and config. It does nothing in projects that have no ESLint config or have not installed ESLint.

## Develop

`course-api/` is a sample Express API to test the plugin against. From the repo root:

```bash
(cd course-api && npm install)
claude --plugin-dir .
```

Loaded this way, the whole repo counts as plugin files, so Claude Code asks you to approve each edit to `course-api/`.

To check the structure, run `claude plugin validate .` and `node .github/scripts/validate-plugin.js`. Raise `version` in `.claude-plugin/plugin.json` with every release.

The original assignment brief is in [PROJECT.md](PROJECT.md).
