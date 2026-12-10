# api-quality

A Claude Code plugin that reviews, tests and fixes the `course-api/` Express service.

It bundles:
- **Agents:** `api-reviewer` (read-only convention review), `api-fixer` (edits code to fix findings), `test-runner` (runs tests and lint, read-only).
- **Command:** `/api-quality:ship-check`, a workflow that reviews and tests in parallel, then fixes, then re-tests.
- **Skill:** `api-conventions`, the course-api layout, error, docs and test rules.
- **Hook:** a `PostToolUse` lint check after edits to `course-api/*.js`.

## Install

```
/plugin marketplace add targanich/claude-multi-agent-workflow
/plugin install api-quality@course-marketplace
```

To try it from a local clone without installing:

```
claude --plugin-dir .
```

See [NOTES.md](NOTES.md) for scoping decisions and how the workflow is ordered.

## Layout

```
.claude-plugin/plugin.json        plugin manifest
.claude-plugin/marketplace.json   marketplace catalog
agents/                           subagents
commands/                         workflow command
skills/api-conventions/SKILL.md   skill
hooks/hooks.json                  hook config
scripts/lint-changed.js           script the hook runs
```

Run the API's own tests with `cd course-api && npm install && npm test`.
