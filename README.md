# quality-gate

A Claude Code plugin that reviews a project, finds untested behavior and writes the missing tests. This repository is both the plugin and the marketplace that offers it.

## Install

In Claude Code:

```
/plugin marketplace add wzfxc/claude-multi-agent-workflow
/plugin install quality-gate@quality-gate
```

Then restart the session or run `/reload-plugins`.

## Use

```
/quality-gate:check course-api
```

The argument is the directory of the project to check. The workflow:

1. **In parallel:** `code-reviewer` and `test-gap-analyzer` read the code.
2. **Then:** `test-writer` turns both reports into tests.
3. **Then:** the tests and lint run, and you get a summary.

The workflow edits test files only. It does not fix source code.

## Components

| Component | Name | What it does |
|---|---|---|
| Command | `/quality-gate:check` | Runs the workflow |
| Subagent | `quality-gate:code-reviewer` | Read-only review (sonnet) |
| Subagent | `quality-gate:test-gap-analyzer` | Read-only coverage analysis (haiku) |
| Subagent | `quality-gate:test-writer` | Writes tests (sonnet) |
| Skill | `quality-gate:review-checklist` | Node and Express review checklist |
| Hook | `PostToolUse` on `Write` and `Edit` | Lints the edited file with ESLint |

## Requirements

- Node.js 20 or newer on your `PATH`.
- A target project with a `test` script and installed dependencies.
- For the hook: ESLint installed in the project and a flat config (`eslint.config.*`).

## The lint hook

After Claude writes or edits a `.js`, `.cjs`, `.mjs` or `.jsx` file, the hook finds the nearest `eslint.config.*` and lints that file. Errors go back to Claude to fix. Warnings are passed along as context. Without ESLint or a config, the hook does nothing. It does not see files changed through shell commands.

### Security risk

Linting executes code from the project: `eslint.config.js`, everything it imports and the ESLint installed in `node_modules`. The hook does this automatically, with no permission prompt.

This means **permission to edit files is effectively permission to run code**. If Claude can edit without asking, for example in `acceptEdits` mode, a mistake or a prompt injection could change the ESLint config, and the next JavaScript edit would run it, even if shell commands are not allowed.

Enable this plugin only for repositories you trust. For untrusted code, disable it first:

```
/plugin disable quality-gate@quality-gate
```

## Develop

```
cd course-api && npm install --no-package-lock && cd ..
claude --plugin-dir .
```

With `--plugin-dir .` the whole repository counts as the plugin folder, so Claude Code treats edits to `course-api/` as edits to sensitive files. Approve them when asked. In a non-interactive run they are refused, so test there against a copy of `course-api/` outside the repository. An installed plugin does not have this restriction on your project.

Use `/reload-plugins` after changing plugin files. Check the structure with `node .github/scripts/validate-plugin.js` and `claude plugin validate .`.

Raise `version` in `.claude-plugin/plugin.json` for every release; installed copies update only when it changes.
