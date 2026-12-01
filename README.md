# quality-crew

A Claude Code plugin that runs a small code-quality crew on an Express API: a reviewer and a docs checker work **in parallel**, then a test writer turns the reviewer's findings into tests.

This repository is both the plugin and the marketplace that offers it. `course-api/` is the sample Express API the plugin is tested against.

## Install

```
/plugin marketplace add sinestetiqua-svg/claude-multi-agent-workflow
/plugin install quality-crew@sinestetiqua-tools
```

To try it from a local clone instead: `claude --plugin-dir .` from the repo root.

## What's inside

| Component | Name | What it does |
|---|---|---|
| Command | `/quality-crew:quality-check [folder]` | Runs the whole workflow on a project folder (default `course-api`). |
| Subagent | `code-reviewer` | Read-only review: bugs, validation, 404 handling, error shape. Lists untested behaviour. Sonnet. |
| Subagent | `docs-checker` | Read-only: compares the API docs with the routes, endpoint by endpoint. Haiku. |
| Subagent | `test-writer` | Writes tests for given cases (only under `tests/`) and runs `npm test`. Sonnet. |
| Skill | `course-api-tests` | How tests are written in the course API: `node:test`, `supertest`, `store.reset()`, success/400/404 per endpoint. |
| Hook | PostToolUse on Edit/Write | Runs `node --check` on every edited `.js` file and sends syntax errors back to Claude. |

## The workflow

```
/quality-crew:quality-check course-api

  ┌─ code-reviewer ─┐      (parallel)
  └─ docs-checker  ─┘
          │  waits for the review
          ▼
     test-writer          (dependent: writes tests for the reviewer's "untested behaviour")
          │
          ▼
   one combined report
```

## Requirements

Node.js (the hook runs a small Node script, and the test writer runs `npm test`). Inside `course-api/`, run `npm install` once.
