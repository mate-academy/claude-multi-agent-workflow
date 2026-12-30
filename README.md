# api-quality

A Claude Code plugin that checks the quality of a Node/Express API with one command. It reviews the code and looks for test gaps at the same time, then writes the missing tests from both results.

## Install

```
/plugin marketplace add moggoly/claude-multi-agent-workflow
/plugin install api-quality@moggoly-plugins
```

## Use

```
/api-quality:quality-check course-api
```

Leave out the path to check the project you are in. The workflow adds tests but never changes application code.

```
code-reviewer ────┐
                  ├──> test-writer ──> verify and report
test-gap-finder ──┘
   (parallel)          (dependent)
```

## What's inside

| Piece | Name | Purpose |
|---|---|---|
| Command | `/api-quality:quality-check` | Runs the whole workflow |
| Subagent | `api-quality:code-reviewer` | Finds bugs and broken conventions (read-only, Opus) |
| Subagent | `api-quality:test-gap-finder` | Lists untested endpoint cases (read-only, Haiku) |
| Subagent | `api-quality:test-writer` | Writes and runs the missing tests (Sonnet) |
| Skill | `api-quality:api-test-patterns` | Patterns for `node:test` and supertest |
| Hook | `PostToolUse` on Edit and Write | Lints each JavaScript file after Claude edits it |

The hook uses the ESLint installed in your project. Without one, it does nothing.

## Develop

`course-api/` is a small Express API to test against.

```
cd course-api && npm install && cd ..
claude --plugin-dir .
```

Claude Code protects the files of a loaded plugin, and with `--plugin-dir .` that includes `course-api/`. Approve the edits to `course-api/tests/` when it asks. An installed plugin working on your own project does not have this extra prompt.

Run `/reload-plugins` after editing the plugin, and `node .github/scripts/validate-plugin.js` to check its structure. Increase `version` in `.claude-plugin/plugin.json` for each release.

See [NOTES.md](NOTES.md) for the design decisions.
