# api-quality

A Claude Code plugin that runs a multi-agent code quality workflow on an Express API.

## What is inside

| Component | Name | Purpose |
|---|---|---|
| Subagent | `api-reviewer` | Read-only reviewer (Read, Grep, Glob) |
| Subagent | `test-writer` | Writes and runs tests (can edit files) |
| Command | `/api-quality:quality-check` | Runs both agents as a workflow |
| Skill | `express-route-conventions` | Project conventions for routes |
| Hook | `PostToolUse` on Write/Edit | Syntax-checks edited `.js` files |

## Install

```
/plugin marketplace add VyacheslavKokayko/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

## Use

```
/api-quality:quality-check course-api/
```

## Local testing

```
cd course-api && npm install && cd ..
claude --plugin-dir .
```
