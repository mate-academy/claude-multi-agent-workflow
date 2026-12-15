# code-quality plugin

A Claude Code plugin (and its own marketplace) bundling a multi-agent code quality workflow.

| Piece | Name |
|---|---|
| Subagents | `code-reviewer` (read-only), `test-writer` (edits/writes) |
| Command | `/code-quality:quality-check [path]` |
| Skill | `api-conventions` |
| Hook | PostToolUse lint of edited `.js` files (`scripts/lint-edited.js`) |

## Install

```
/plugin marketplace add viacheslav-kolesnyk/claude-multi-agent-workflow
/plugin install code-quality@code-quality-marketplace
```

## Try locally

```
cd course-api && npm install && cd ..
claude --plugin-dir .
/quality-check course-api
```

See `NOTES.md` for design decisions.
