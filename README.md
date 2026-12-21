# scope-kit

A Claude Code plugin for scoped implementation: check what was asked, then change only that slice.

## What it does

Two subagents, one workflow command, a skill for staying inside the asked set, and a hook that blocks commit and push.

The included Express API in `course-api/` is the sample codebase the workflow is meant to run against.

## Commands

`/scope-kit:do-asked` — runs two scope checks in parallel, then a write step that applies only the agreed slice.

## Subagents

`scope-checker` — read-only. Reports what is in scope, what is missing, and whether the request is a question or an instruction.

`slice-writer` — edits code. Applies the agreed slice and nothing else.

## Skill

`asked-scope` — stay inside the asked set; a question is not a file change.

## Hook

Before a Bash tool call, blocks `git commit` and `git push`.

## How to use

From the repo root:

```
claude --plugin-dir .
```

Then run `/scope-kit:do-asked`, or ask Claude to apply only the asked slice.

After edits, run `/reload-plugins`.

## Marketplace

This repo is also the marketplace:

```
/plugin marketplace add hellvita/claude-multi-agent-workflow
/plugin install scope-kit@scope-kit-marketplace
```
