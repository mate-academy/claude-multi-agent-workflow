# api-quality-kit

A Claude Code plugin that runs a code-quality workflow on an Express API: it reviews the code and finds untested cases in parallel, then writes tests for the gaps. This repository is both the plugin and the marketplace that offers it. The example API it works on is in `course-api/`.

## Install

```
/plugin marketplace add Yurii-Sokol/claude-multi-agent-workflow
/plugin install api-quality-kit@yurii-sokol-plugins
```

Or load it from a local checkout, from the repo root: `claude --plugin-dir .`

## What it adds

| Component | Name | What it does |
|---|---|---|
| Command | `/api-quality-kit:quality-check [api folder]` | Runs the whole workflow. Step 1 runs `api-reviewer` and `test-gap-finder` in parallel; step 2 runs `test-writer` on their results; step 3 reports. Defaults to `course-api`. |
| Subagent | `api-reviewer` | Read-only (`Read, Grep, Glob`, `sonnet`). Reviews routes and the data store; returns findings by severity. |
| Subagent | `test-gap-finder` | Read-only (`Read, Grep, Glob`, `haiku`). Lists endpoints and status codes that no test covers. |
| Subagent | `test-writer` | Can write (`Read, Grep, Glob, Write, Edit, Bash`, `sonnet`). Adds tests in `tests/` and runs `npm test`; never edits application code. |
| Skill | `api-conventions` | The API's conventions: structure, status codes, error shape, test style. Used by the reviewer and the test writer. |
| Hook | `PostToolUse` on `Write` and `Edit` | Runs ESLint on a JavaScript file right after Claude edits it and feeds problems back. The script is `scripts/lint-edited-file.js`, referenced through `${CLAUDE_PLUGIN_ROOT}`. |

## Try it

```
cd course-api && npm install
cd ..
claude --plugin-dir .
```

Then run `/api-quality-kit:quality-check course-api`. After editing a plugin file, run `/reload-plugins`.

## Structure

```
.
├── .claude-plugin/
│   ├── plugin.json
│   └── marketplace.json
├── agents/        api-reviewer.md, test-gap-finder.md, test-writer.md
├── commands/      quality-check.md
├── skills/        api-conventions/SKILL.md
├── hooks/         hooks.json
├── scripts/       lint-edited-file.js
├── course-api/    the API the plugin is tested against
├── NOTES.md       scoping and orchestration decisions
└── README.md
```

## Validation

The **Validate plugin** check runs on every push. Run it locally with `node .github/scripts/validate-plugin.js`.
