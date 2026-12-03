# multi-agent-workflow

A Claude Code plugin that bundles a multi-agent workflow: scoped subagents, an orchestrating command, a skill, and a hook.

## Components

- `agents/` — scoped subagents
- `commands/` — the workflow command that orchestrates the subagents
- `skills/` — supporting skill(s)
- `hooks/` — hooks that round out the workflow

## Install

```
/plugin marketplace add <this-repo>
/plugin install multi-agent-workflow@<marketplace-name>
```

## Local testing

```
claude --plugin-dir .
```
