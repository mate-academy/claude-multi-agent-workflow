# NOTES

## What the plugin does and how to install it

`api-quality` reviews an Express API with two read-only reviewers running in
parallel, then hands their findings to a test-writing agent. A hook syntax-checks
every JavaScript file Claude edits, and a skill documents the route conventions.

Install:

```
/plugin marketplace add VyacheslavKokayko/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

Run it with `/api-quality:quality-check course-api/`.

## Scoping decision

`api-reviewer` only gets `Read, Grep, Glob`. A reviewer that can edit files would
be tempted to fix things itself, which hides the problems from the user and mixes
review with changes. Read-only tools make it safe to run several reviewers at the
same time. `test-writer` is the only agent with `Write, Edit, Bash`, because it
must create test files and run the suite. Both use `sonnet`: finding security and
validation problems needs real judgement, and writing correct tests does too.

## Orchestration decision

The two reviewers run in parallel because they look at different parts of the
code (routes vs data layer and tests), read-only, and do not need each other's
output, so running together saves time. `test-writer` runs after them because it
needs the merged list of findings and untested routes. Starting it earlier would
mean writing tests without knowing what to test.
