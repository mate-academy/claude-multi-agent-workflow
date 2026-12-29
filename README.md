# quality-kit

A Claude Code plugin that reviews code, finds missing tests and adds them. This repo is both the plugin and the marketplace that offers it.

## Install

    /plugin marketplace add Etobicoke-Michael/claude-multi-agent-workflow
    /plugin install quality-kit@quality-kit-marketplace

## What it adds

| Component | What it does |
|---|---|
| `/quality-kit:quality-check <folder>` | Runs the reviewer and test auditor in parallel, then the test writer, then `npm test` |
| `code-reviewer` subagent | Finds bugs and missing validation. Read-only |
| `test-auditor` subagent | Lists untested behaviour. Read-only |
| `test-writer` subagent | Adds tests. Edits test files only |
| `api-conventions` skill | Rules for routes, errors and tests in an Express API like `course-api/` |
| Lint hook | Runs ESLint on a JavaScript file after it is edited, if its project has ESLint set up |

## Try it on the included API

Install the plugin (above), then from this repo:

    cd course-api && npm install && cd ..
    claude

Run `/quality-kit:quality-check course-api`.

Prefer this over `claude --plugin-dir .` from this repo: it makes the whole repo the plugin's folder, so Claude Code asks for approval before the test writer edits `course-api/`, and a headless run cannot answer.
