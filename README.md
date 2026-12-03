# code-quality

A Claude Code plugin that reviews an Express API, finds untested behaviour, and writes the missing tests. This repository is both the plugin and the marketplace that offers it.

## Install

In Claude Code:

```
/plugin marketplace add Sardor-Tozhiyev/claude-multi-agent-workflow
/plugin install code-quality@sardor-plugins
```

To try it from a local clone instead:

```
claude --plugin-dir .
```

## Use

```
/code-quality:quality-check course-api
```

The argument is the path to the project. Without it, the current directory is used.

The workflow:

1. `code-reviewer` and `coverage-analyzer` run in parallel.
2. `test-writer` receives both reports and writes the missing tests.
3. The project's tests are run and the results are summarized.

Tests that expose a bug are left failing, and you are asked before any application code is fixed.

## What is included

| Component | Name | Purpose |
|---|---|---|
| Command | `quality-check` | Runs the workflow |
| Subagent | `code-reviewer` (sonnet, read-only) | Finds bugs, validation gaps, and error handling problems |
| Subagent | `coverage-analyzer` (haiku, read-only) | Lists untested endpoints and status codes |
| Subagent | `test-writer` (sonnet, can edit and run) | Writes tests and runs them |
| Skill | `api-conventions` | Conventions for routes, validation, errors, and tests |
| Hook | `PostToolUse` on `Edit\|Write` | Lints the JavaScript file that was just changed |

## Requirements

- Node.js on your `PATH`.
- For the lint hook, the target project needs an `eslint.config.js` (or `.cjs`, `.mjs`) and a local ESLint install. Without them the hook does nothing.
- The hook runs the target project's own ESLint and its config, which is code from that project. Use the plugin only in projects you trust.

## Try it on the sample API

```
cd course-api
npm install
npm test
```

Then run `/code-quality:quality-check course-api` from the repository root.
