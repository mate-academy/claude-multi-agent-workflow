# Notes

## What it does and how to install

quality-gate reviews an Express API and adds tests for the problems it finds.

```
/plugin marketplace add sachinramsuran/claude-multi-agent-workflow
/plugin install quality-gate@sachin-quality
```

Then run `/quality-gate:review` from the repository root or from `course-api/`.

## A scoping decision

`code-reviewer` and `coverage-auditor` get only Read, Grep and Glob. Their job is to report, and
without Edit, Write or Bash a review cannot change the code it is judging. `coverage-auditor`
runs on Haiku because matching routes to tests is mechanical. `code-reviewer` runs on Sonnet
because finding logic and validation bugs needs more judgement. Only `test-writer` can edit and
run commands, and its instructions limit edits to `tests/`. That limit is an instruction, not
something the tool list enforces.

## Parallel versus sequential

The review and the coverage audit both only read the source, and neither needs the other's
output, so they run in parallel. The test writer depends on both reports, since they decide
which tests to write, so it starts only after both have returned. The final `npm test` run comes
last because it has to include the new tests.
