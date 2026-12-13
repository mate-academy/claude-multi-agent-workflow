# Notes

## What the plugin does and how to install it
`quality-kit` checks one route of the course API: review, docs check and missing tests.

```
/plugin marketplace add trexluix2000/claude-multi-agent-workflow
/plugin install quality-kit@course-tools
/quality-kit:check-route users
```

Until the plugin is merged into `main`, add the branch that holds it instead: `/plugin marketplace add https://github.com/trexluix2000/claude-multi-agent-workflow.git#build-plugin`.

## Scoping decision
`docs-checker` can only read and search, and runs on `haiku`. Comparing a short reference with one route file is a narrow task that needs no judgment about design, so the cheaper model is enough, and a checker that cannot edit cannot "fix" the docs to match a bug. `test-writer` is the only subagent with `Edit` and `Write`, and its instructions limit it to `tests/`. That limit is an instruction, not something its `tools` line enforces.

## Orchestration decision
The review and the docs check run in parallel because neither needs the other's result and neither writes files. The tests run afterwards because `test-writer` needs the reviewer's list of missing cases; started earlier, it would have to guess or repeat the review. `npm test` runs last, once the new tests exist.
