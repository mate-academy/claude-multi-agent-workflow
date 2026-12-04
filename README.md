# code-quality plugin

A Claude Code plugin that bundles a multi-agent code quality workflow.

| Piece | Name |
|---|---|
| Subagent (read-only) | `code-reviewer` |
| Subagent (writes tests) | `test-writer` |
| Command | `/code-quality:quality-check` |
| Skill | `api-conventions` |
| Hook | PostToolUse lint on `Edit`/`Write` of `.js` files |

## Install

```
/plugin marketplace add <your-github-user>/<your-repo>
/plugin install code-quality@code-quality-marketplace
```

## Try locally

```
cd course-api && npm install && cd ..
claude --plugin-dir .
/code-quality:quality-check course-api
```

Use `/reload-plugins` after editing plugin files. See `NOTES.md` for design decisions.
