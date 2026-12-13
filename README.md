# code-quality

A Claude Code plugin that reviews an Express API, finds untested cases, writes the missing tests and reports the result. This repo is both the plugin and its marketplace (`rkarchagin-marketplace`). The Express API in `course-api/` is the codebase it is tested against.

## What's inside

**Command**
- `/code-quality:quality-check [folder]` — runs the whole workflow on a folder (default `course-api`). Step 1 runs `code-reviewer` and `coverage-scout` in parallel; step 2 gives both results to `test-writer`; step 3 summarizes findings, tests added and the `npm test` result.

**Agents** (`agents/`)
- `code-reviewer` — read-only (Read, Grep, Glob; sonnet). Reviews routes for bugs, missing validation and missing 404s; returns a numbered list with file:line and severity.
- `coverage-scout` — read-only (Read, Grep, Glob; haiku). Lists endpoints and status codes (200/400/404) with no test.
- `test-writer` — can write (Read, Grep, Glob, Write, Edit, Bash; sonnet). Writes or extends tests in the existing style, runs `npm test`, returns files changed and the result.

**Skill**
- `express-tests` — how tests are written in this API (`node:test`, `supertest`, status-code checks). Fires when asked to write or fix tests for an Express endpoint.

**Hook**
- `PostToolUse` on `Write|Edit` runs `scripts/check-syntax.js`, which runs `node --check` on any `.js` file just written or edited. A syntax error is printed to stderr (exit code 2) so Claude sees it and fixes it.

## Install from the marketplace

```
/plugin marketplace add rkarchagin/claude-multi-agent-workflow
/plugin install code-quality@rkarchagin-marketplace
```

Then run `/code-quality:quality-check course-api`.

To try it locally without installing: `claude --plugin-dir .` from the repo root.
