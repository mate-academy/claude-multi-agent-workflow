# scope-kit notes

## What it does

A plugin that keeps implementation inside the asked set.

Two subagents check the request against the tree, then a writer applies only the agreed slice. A skill reminds Claude to stay in that set. A hook blocks commit and push.

## Install

From this repo:

```
claude --plugin-dir .
```

Or as a marketplace, after the repo is on GitHub:

```
/plugin marketplace add hellvita/claude-multi-agent-workflow
/plugin install scope-kit@scope-kit-marketplace
```

The sample app to run against lives in `course-api/`.

## Scoping decision

`scope-checker` is read-only (`Read`, `Grep`, `Glob`) and uses `haiku`.

It only reports. It never needs to write, and the job is a short match of request to files.

`slice-writer` gets `Write` and `Edit` and uses `sonnet`.

It changes code, so it needs write tools and a stronger model. It still has no Bash, so it cannot commit.

## Orchestration decision

The two scope checks run in parallel because they do not need each other's output: one reads the request against the tree, the other reads related tests.

`slice-writer` waits. It must see both reports before it touches a file, so it does not edit something only one pass thought was in scope.
