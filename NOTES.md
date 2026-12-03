# Notes

## What the plugin does, and how to install it

`multi-agent-workflow` bundles a review-and-test-coverage workflow for Express
API routes:

- `agents/api-reviewer.md` — a read-only subagent that reviews changed route
  handlers for correctness and security issues.
- `agents/test-writer.md` — a subagent that backfills missing Jest test
  coverage and writes regression tests for specific bugs.
- `commands/harden.md` — the `/harden` command, which runs both subagents as
  a workflow (see below).
- `skills/api-route-checklist/SKILL.md` — a shared checklist (validation,
  error handling, status codes, response shape, test coverage) both
  subagents apply when reviewing or writing against a route.
- `hooks/hooks.json` — a `PostToolUse` hook that lints a route file with
  ESLint immediately after it's edited or written, via a bundled script
  referenced through `${CLAUDE_PLUGIN_ROOT}` so it resolves regardless of
  install location.

To install:

```
/plugin marketplace add mshytsik/claude-multi-agent-workflow
/plugin install multi-agent-workflow@claude-multi-agent-workflow
```

To test locally without installing, run `claude --plugin-dir .` from the repo
root.

## Scoping decision: why api-reviewer and test-writer differ

`api-reviewer` is restricted to `Read, Grep, Glob` and runs on `opus`. It
only ever reads code and reasons about it — it never needs to write
anything, so giving it write access would just be unused attack surface.
Review (spotting injection risk, missing validation, auth gaps) is the
harder reasoning task of the two, which is why it gets the stronger model.

`test-writer` gets `Read, Write, Edit, Bash, Grep, Glob` and runs on
`sonnet`. It has to create/modify test files and run the test suite, so it
needs write and shell access that `api-reviewer` doesn't. Writing tests from
an existing convention is more mechanical than security review, so `sonnet`
is enough — there's no need to pay for `opus` reasoning on a job that's
mostly pattern-following plus running `npm test`.

## Why the workflow command's steps are parallel vs sequential

`/harden`'s Stage 1 (api-reviewer + test-writer backfilling baseline
coverage) runs in parallel because the two tasks don't depend on each
other's output — a review of the current code and a check for untested
happy-path/validation branches can both be done purely by reading the same
target files. Running them at the same time costs nothing extra.

Stage 2 (test-writer writing regression tests for findings) has to be
sequential: it needs `api-reviewer`'s findings as input — it can't know
what bad input/request to reproduce in a regression test until the
reviewer has reported a specific bug. There's a genuine data dependency
here, not just an ordering preference, so this step waits for Stage 1 to
finish rather than racing it.
