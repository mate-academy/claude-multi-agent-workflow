# course-quality-kit

A Claude Code plugin (version 0.1.0) for code quality on the Express API in `course-api/`. It bundles a read-only code reviewer, a test writer, a workflow command, an API testing skill, and a hook that warns about `.only` in test files.

## Components

| Component | Path | Purpose |
| --- | --- | --- |
| Manifest | `.claude-plugin/plugin.json` | Plugin name and version |
| Marketplace | `.claude-plugin/marketplace.json` | Lists this plugin for `/plugin install` |
| Subagent: code-reviewer | `agents/code-reviewer.md` | Sonnet; reads `Read, Grep, Glob`; reviews API source, changes nothing |
| Subagent: test-writer | `agents/test-writer.md` | Haiku; `Read, Grep, Glob, Edit, Write`; writes tests under `course-api/tests/` only |
| Workflow command | `commands/quality-check.md` | `/course-quality-kit:quality-check [focus]`; runs both subagents in parallel, then tests, then one report |
| Skill | `skills/api-test-guidelines/SKILL.md` | Testing rules for the Express, `node:test`, supertest stack |
| Hook | `hooks/hooks.json` + `hooks/scripts/warn-test-only.js` | After Edit or Write, warns on `test.only`, `describe.only`, `it.only` in test files; does not modify files |

## Install

From a checkout of this repo:

```
/plugin marketplace add <path or URL of this repo>
/plugin install course-quality-kit@course-quality-kit-marketplace
```

To load it for a session without installing:

```
claude --plugin-dir .
```

Then use `/reload-plugins` after edits.

## Use

1. Install the API dependencies once: `cd course-api && npm install`.
2. Run `/course-quality-kit:quality-check` (optionally with a focus, for example `users routes`).
3. Read the merged report: review findings, tests added, test results, and gaps.

Run the API tests directly with `cd course-api && npm test`.

## Requirements

- Claude Code with plugin support.
- Node.js 20 or later for the hook script and the API tests.
- `course-api` dependencies installed for the test run.

## Limits

- The hook checks only for `test.only`, `describe.only`, and `it.only`. It does not check for `.skip` or other patterns.
- The `test-writer` path limit (only `course-api/tests/`) is an instruction in the agent body. The tools line cannot restrict paths.
- The plugin does not change the API source. A failing test that exposes a bug is reported, not fixed.

See `NOTES.md` for scoping and orchestration decisions.
