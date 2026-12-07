# code-quality: a Claude Code plugin

One command reviews your API changes, finds what isn't tested, and writes the missing tests. A lint hook keeps every edited file clean, and a skill keeps new tests in the project's style.

This repo is both the plugin and the marketplace that offers it. `course-api/` is the small Express API it was built and tested against.

## Install

In Claude Code:

```
/plugin marketplace add juliaazeva-maker/claude-multi-agent-workflow
/plugin install code-quality@julia-plugins
```

To try it from a local clone without installing, start Claude Code from the repo root with:

```bash
claude --plugin-dir .
```

## What's inside

| Component | Name | What it does |
|---|---|---|
| Command | `/code-quality:check [folder]` | Runs the whole workflow (below). Defaults to `course-api/`. |
| Subagent | `code-reviewer` | **Read-only** (Read, Grep, Glob · sonnet). Reviews routes and the store for bugs, weak validation, wrong status codes and doc drift. |
| Subagent | `coverage-mapper` | **Read-only** (Read, Grep, Glob · haiku). Builds a table of every endpoint and status code, and whether a test covers it. |
| Subagent | `test-writer` | **Writes tests** (Read, Grep, Glob, Write, Edit, Bash · sonnet). Adds the missing tests under `tests/` and runs `npm test`. It never touches app code. |
| Skill | `api-test-conventions` | How API tests are written here: `node:test` + supertest, `store.reset()` in `beforeEach`, one status code per test. It fires on requests like "add tests for PUT /users/:id". |
| Hook | `PostToolUse` → `scripts/lint-js.js` | After any Edit or Write to a `.js` file, runs the project's own ESLint `--fix` on it and sends unfixable errors back to Claude. |

## The `/code-quality:check` workflow

```
            ┌─ code-reviewer ───┐
scope ──►   │   (in parallel)   │ ──► test-writer ──► report
            └─ coverage-mapper ─┘     (waits for both)
```

1. **Scope:** the files changed on your branch, or every route if nothing changed.
2. **In parallel:** `code-reviewer` reviews the files while `coverage-mapper` maps endpoints to tests.
3. **Then, in sequence:** `test-writer` gets both lists merged and writes the missing tests.
4. **Report:** review findings, coverage before and after, the tests added, and anything that needs a code fix.

## Try it on the bundled API

```bash
cd course-api && npm install && cd ..
claude --plugin-dir .
```

Then, in Claude Code:
- `/code-quality:check`: the full workflow against `course-api/`
- *"what's untested in course-api?"*: Claude should reach for `coverage-mapper`
- *"add a test for the 400 case of POST /users"*: the `api-test-conventions` skill applies
- Ask Claude to add a line with an undefined variable to a route, and the hook reports the ESLint error.

After editing plugin files, run `/reload-plugins`.

## Layout

```
.claude-plugin/
  plugin.json          # manifest (name, version)
  marketplace.json     # catalog: this repo as a marketplace
agents/                # code-reviewer, coverage-mapper, test-writer
commands/check.md      # /code-quality:check
skills/api-test-conventions/SKILL.md
hooks/hooks.json       # PostToolUse lint hook
scripts/lint-js.js     # run by the hook via ${CLAUDE_PLUGIN_ROOT}
course-api/            # the API used for testing (not part of the plugin)
NOTES.md               # design decisions
```
