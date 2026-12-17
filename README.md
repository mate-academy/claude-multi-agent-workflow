# api-quality

A Claude Code plugin that bundles a code-quality workflow for an Express API: a read-only reviewer subagent, a test-writing subagent, a workflow command that orchestrates them, a skill, and a lint hook.

## Install

```
/plugin marketplace add tobywipebookcode/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

To try it locally from the repo root:

```
claude --plugin-dir .
```

## Layout

```
.claude-plugin/plugin.json   plugin manifest (name, version)
agents/                      scoped subagents
commands/                    workflow command
skills/                      skills (skills/<name>/SKILL.md)
hooks/                       hooks (hooks/hooks.json)
course-api/                  Express API used to test the plugin
```

## Components

_Filled in as the plugin is built._

---

The original course brief for this project is in this repo's git history (commit `2625338`, `README.md`).
