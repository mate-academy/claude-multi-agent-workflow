# Project notes: qa-kit

## What the plugin does and how to install it

qa-kit runs a code quality workflow on the Express API in `course-api/`. One command, `/qa-kit:quality-check`, reviews the route code and finds missing tests at the same time, then writes tests for the gaps and runs them. The plugin also has a skill with the test conventions of the API and a hook that blocks dangerous shell commands.

Install:

```
/plugin marketplace add Ahavrush
/plugin install qa-kit@qa-kit-marketplace
```

## Scoping decision

<!-- Rewrite in your own words. -->

`test-gap-finder` got only read and search tools (`Read, Grep, Glob`) and the `haiku` model. Its job is mechanical: list routes, search the tests, fill in a table. It does not need to change anything, so it cannot, and a smaller, faster model is enough for this kind of searching.

`route-reviewer` is also read-only, but it uses `sonnet`, because finding real bugs needs more careful reasoning than listing routes.

`test-writer` is the only agent with `Edit`, `Write` and `Bash`, because writing and running tests is its whole job. Its instructions also limit it to `course-api/tests/`, so it cannot change application code.

## Orchestration decision

<!-- Rewrite in your own words. -->

Reviewing routes and finding test gaps do not depend on each other and both only read code, so the command runs them in parallel. That makes the workflow faster, and two read-only agents cannot conflict over the same files.

Writing tests depends on both results: test-writer needs the gap list, and the reviewer's bugs tell it which extra tests to add. So this step runs only after both parallel tasks have finished.

## Testing log

<!-- Fill in with what really happened when you ran it. -->

- Loaded locally with `claude --plugin-dir .`: ...
- `/qa-kit:quality-check` on course-api: ...
- Hook test: ...
- Installed from the marketplace in a new session: ...
