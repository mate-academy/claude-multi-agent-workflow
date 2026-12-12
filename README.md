# api-quality

A Claude Code plugin that runs a code quality workflow on a small Express API. Two read-only subagents review the code and map its test coverage in parallel. A third subagent then writes tests for every gap and every bug they found, runs the suite, and reports back. An ESLint hook checks every JavaScript file Claude edits, and a skill teaches all of them the API's conventions.

This repository is both the plugin and the marketplace that offers it. `course-api/` is a sample Express API to try the plugin on.

## Install

In Claude Code:

```
/plugin marketplace add shpachyk98/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

To try it from a local clone without installing:

```bash
git clone https://github.com/shpachyk98/claude-multi-agent-workflow.git
cd claude-multi-agent-workflow
(cd course-api && npm install)
claude --plugin-dir .
```

## Use

```
/api-quality:quality              # runs on course-api/
/api-quality:quality path/to/api  # runs on another Express API folder
```

The command runs three steps:

1. **In parallel:** `code-reviewer` lists bugs and convention issues, and `coverage-mapper` lists the route and status-code cases that have no test.
2. **After step 1:** `test-writer` adds a passing test for each coverage gap and a to-do test for each bug, then runs `npm test` and `npm run lint`.
3. **After step 2:** the main session runs the tests and linter again and writes one quality report.

The workflow only adds tests. It never changes route, store or server code - fixing the bugs it finds is left to you.

## Components

| Component | Path | Namespaced name | What it does |
|-----------|------|-----------------|--------------|
| Subagent | [agents/code-reviewer.md](agents/code-reviewer.md) | `api-quality:code-reviewer` | Reviews routes, store and server for bugs and convention issues. Tools: Read, Grep, Glob. Model: Sonnet. |
| Subagent | [agents/coverage-mapper.md](agents/coverage-mapper.md) | `api-quality:coverage-mapper` | Maps each route and response case to the tests that cover it. Tools: Read, Grep, Glob. Model: Haiku. |
| Subagent | [agents/test-writer.md](agents/test-writer.md) | `api-quality:test-writer` | Writes tests for gaps and bugs, then runs tests and lint. Tools: Read, Grep, Glob, Write, Edit, Bash. Model: Sonnet. |
| Command | [commands/quality.md](commands/quality.md) | `/api-quality:quality` | Runs the three subagents as the workflow above. |
| Skill | [skills/api-conventions/SKILL.md](skills/api-conventions/SKILL.md) | `api-quality:api-conventions` | Layout, validation, status code, error shape and test conventions. Preloaded into all three subagents. |
| Hook | [hooks/hooks.json](hooks/hooks.json) | PostToolUse on `Write` and `Edit` | Runs [scripts/lint-edited-file.js](scripts/lint-edited-file.js), which lints the edited `.js` file with the project's own ESLint and sends errors back to Claude. |

## Requirements

- Claude Code with plugin support.
- Node.js 18 or newer (the hook script and `node:test` need it).
- For the lint hook: ESLint installed in the target project (`npm install` in that project). Without it the hook does nothing.

## Versioning

The version lives in [.claude-plugin/plugin.json](.claude-plugin/plugin.json) and follows semantic versioning. Bump it with every release so installed copies pick up the update with `/plugin marketplace update api-quality-marketplace`.

See [NOTES.md](NOTES.md) for the design decisions.
