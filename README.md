# api-quality — a Claude Code plugin

A code-quality workflow for Express APIs, packaged as a Claude Code plugin. One command runs a review and a test baseline in parallel, then writes a test for every problem found, then reports.

This repo is both the plugin and the marketplace that offers it. The `course-api/` folder is a small Express API to try it on.

## What's inside

| Part | Name | What it does |
|---|---|---|
| Subagent | `api-quality:api-reviewer` | Reads routes and the store, checks them against the project's conventions, returns a ranked findings list. Read-only. |
| Subagent | `api-quality:test-writer` | Writes one test per finding, runs `npm test`, reports pass / fail. Touches test files only. |
| Command | `/api-quality:check [folder]` | The workflow: two reviewers + test/lint baseline in parallel → test-writer on the merged findings → one short report. |
| Skill | `api-quality:review-checklist` | The checklist the reviewer follows (input, status codes, error shape, store-only data access, severity). |
| Hook | `PostToolUse` on Write / Edit | Lints every `.js` file Claude writes or edits (`scripts/lint-changed.js`), and sends problems back to Claude to fix. |

## Install

```
/plugin marketplace add evabecvarova/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

To try it from a local clone instead:

```
claude --plugin-dir .
```

## Use

```
cd course-api && npm install
/api-quality:check course-api
```

The hook needs Node and ESLint installed in the project (`npm install`); without ESLint it stays silent.

## Layout

```
.claude-plugin/plugin.json        manifest (name, version)
.claude-plugin/marketplace.json   marketplace catalog
agents/                           api-reviewer.md, test-writer.md
commands/check.md                 the workflow command
skills/review-checklist/SKILL.md  the review checklist
hooks/hooks.json                  lint-on-edit hook
scripts/lint-changed.js           script the hook runs (via ${CLAUDE_PLUGIN_ROOT})
course-api/                       the Express API used for testing
```

Design notes: [NOTES.md](NOTES.md).
