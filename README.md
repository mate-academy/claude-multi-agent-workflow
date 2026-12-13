# quality-kit

A Claude Code plugin that checks one API route end to end with a single command. This repository is both the plugin and the marketplace (`course-tools`) that offers it.

## Install

```
/plugin marketplace add trexluix2000/claude-multi-agent-workflow
/plugin install quality-kit@course-tools
```

Until the plugin is merged into `main`, add the branch that holds it instead: `/plugin marketplace add https://github.com/trexluix2000/claude-multi-agent-workflow.git#build-plugin`.

To try it without installing, run `claude --plugin-dir .` from the repository root. Run `npm install` in `course-api/` first.

## What it adds

| Piece | Name | What it does |
|---|---|---|
| Command | `/quality-kit:check-route <resource>` | Reviews the route and checks its docs in parallel, then writes the missing tests. |
| Subagent | `route-reviewer` | Read-only review of a route. |
| Subagent | `docs-checker` | Read-only comparison of the docs with the route. |
| Subagent | `test-writer` | Writes the missing tests. |
| Skill | `api-conventions` | The API's conventions, loaded when an endpoint is added or changed. |
| Hook | `PostToolUse` on `Write` and `Edit` | Lints the edited JavaScript file. |

## Versioning

The version is in `.claude-plugin/plugin.json`: patch for a fix, minor for a new piece, major for a rename or removal.
