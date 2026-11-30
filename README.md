# code-quality

A Claude Code plugin that reviews code, writes tests for what the review finds, and lints JavaScript files as they are edited

## Install

```
/plugin marketplace add gitStereophonic/claude-multi-agent-workflow
/plugin install code-quality@code-quality-marketplace
```

To try it from a clone without installing:

```
claude --plugin-dir .
```

## What is inside

| Component | Name | What it does |
| :- | :- | :- |
| Command | `/code-quality:quality-check [path]` | Runs two reviews, tests and lint in parallel, then writes tests for the findings |
| Agent | `code-quality:code-reviewer` | Read-only review, returns numbered findings |
| Agent | `code-quality:test-writer` | Adds tests for the findings, edits test files only |
| Skill | `code-quality:quality-standards` | Checklist for JavaScript changes |
| Hook | `PostToolUse` on `Write` and `Edit` | Lints the edited `.js`, `.cjs` or `.mjs` file and reports errors to Claude |

## Requirements

- Node.js on your `PATH`
- For the command: `test` and `lint` scripts in `package.json` (a missing one is reported as "not run")
- For the hook: ESLint installed in your project and an `eslint.config.*` file. Without them the hook does nothing. Warnings alone are not reported

The hook runs your project's ESLint and its config, so use it only on projects you trust

## Try it on the sample API

```
cd course-api && npm install && cd ..
claude --plugin-dir .
```

Then run `/code-quality:quality-check course-api`

With `--plugin-dir .` the sample API sits inside the plugin folder, so Claude Code treats its files as sensitive and asks you to approve the test writes
