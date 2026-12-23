# smelly

A code-quality plugin for Claude Code. One command reviews a codebase for bugs and smells, finds the behaviour its tests don't cover, and writes the missing tests. The work runs as a small team of scoped subagents.

The repo is both the plugin and the marketplace that offers it. `course-api/` is the sample Express API it's built and tested against.

## Install

In one step:

```
/plugin install smelly --marketplace Coxy19/claude-multi-agent-workflow
```

Or register the marketplace first, then install from it:

```
/plugin marketplace add Coxy19/claude-multi-agent-workflow
/plugin install smelly@smelly-tools
```

To try it from a clone without installing, run `claude --plugin-dir .` from the repo root.

## What it adds

| Component | Name | What it does |
|---|---|---|
| Command | `/smelly:quality [folder]` | Runs the whole workflow on a folder (default `course-api`) and ends with one report. |
| Subagent | `smelly:smell-reviewer` | Read-only review for bugs, smells and broken project conventions, grouped by severity. |
| Subagent | `smelly:coverage-scout` | Read-only map of what the code promises against what the tests check; returns the gaps. |
| Subagent | `smelly:test-writer` | Writes the missing tests in `tests/`, runs them, and marks real bugs as `todo` tests. |
| Skill | `smelly:api-test-style` | The house style for API tests: `node:test`, supertest, `store.reset()`, one behaviour per test. |
| Hook | PostToolUse on Edit/Write | Lints every edited `.js` file with the nearest ESLint install and sends errors back to Claude. |

## How `/smelly:quality` runs

```
             ┌─ smell-reviewer ─┐
 folder ─────┤                  ├──> test-writer ──> final report
             └─ coverage-scout ─┘
   step 1: in parallel           step 2            step 3
```

1. The reviewer and the scout run at the same time.
2. The test-writer waits for both, then turns their gaps and testable findings into tests.
3. Claude combines everything into one report: findings, tests added and next steps.

The workflow never changes application code. Fixes are left for you to approve.

## Requirements

- Node.js, to run tests and the lint hook
- The hook needs ESLint installed in the project (`npm install` in `course-api/`). Without it, the hook does nothing.

See [NOTES.md](NOTES.md) for the design decisions.

## Layout

```
.
├── .claude-plugin/
│   ├── plugin.json          # manifest
│   └── marketplace.json     # catalog listing this plugin
├── agents/                  # smell-reviewer, coverage-scout, test-writer
├── commands/quality.md      # the workflow
├── skills/api-test-style/SKILL.md
├── hooks/
│   ├── hooks.json
│   └── lint-edited-file.js
└── course-api/              # sample API to run it against
```
