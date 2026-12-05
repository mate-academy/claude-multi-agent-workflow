# Notes: api-quality-kit

## What the plugin does and how to install it

`api-quality-kit` is a code-quality plugin for Express APIs. One command, `/api-quality-kit:quality-check`, reviews the API, finds the untested cases, and writes tests for them. It bundles three subagents (`api-reviewer`, `test-gap-finder`, `test-writer`), the `api-conventions` skill, and a hook that runs ESLint on every JavaScript file Claude edits.

Install it from this repository, which is both the plugin and its marketplace:

```
/plugin marketplace add Yurii-Sokol/claude-multi-agent-workflow
/plugin install api-quality-kit@yurii-sokol-plugins
```

To try it without installing, run `claude --plugin-dir .` from the repo root, then `/api-quality-kit:quality-check course-api`. Run `cd course-api && npm install` once first so the tests and ESLint can run.

## Scoping decision: why each subagent got its tools and model

`api-reviewer` and `test-gap-finder` only get `Read, Grep, Glob`. Their job is to look and report, so they cannot change anything, and a review can never alter the code it is judging. `test-writer` is the only agent with `Write`, `Edit` and `Bash`, because it has to create test files and run `npm test`. Its prompt also limits it to `tests/`, so a failing test is reported as a bug and not "fixed" by editing application code.

The models match the difficulty of each job. `test-gap-finder` only compares a list of routes with a list of tests, so it uses the cheap, fast `haiku`. `api-reviewer` has to spot subtle bugs and `test-writer` has to write correct tests, so both use `sonnet`.

## Orchestration decision: what runs in parallel and what in sequence

In step 1, `api-reviewer` and `test-gap-finder` run in parallel. They read the same files but neither needs the other's output, so running them together takes about as long as the slower one.

In step 2, `test-writer` runs after both. It needs the uncovered cases from `test-gap-finder` to know what to write, and the review findings from `api-reviewer` to know which bugs a test should catch. Starting it earlier would mean writing tests from guesses, so it waits for both reports.
