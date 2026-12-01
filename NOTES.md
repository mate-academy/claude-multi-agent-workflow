# NOTES

*Built by Claude at my request.*

## What the plugin does and how to install it

`quality-crew` runs a code-quality pass on an Express API. One command, `/quality-crew:quality-check [folder]`, starts a review and a docs check in parallel, then has a test writer add tests for the gaps the review found, and combines everything into one report. The plugin also ships a skill (`course-api-tests`) that describes how tests are written in this API, and a PostToolUse hook that syntax-checks every JavaScript file Claude edits.

Install it from this repo, which is also its marketplace:

```
/plugin marketplace add sinestetiqua-svg/claude-multi-agent-workflow
/plugin install quality-crew@sinestetiqua-tools
```

Or load it from a clone with `claude --plugin-dir .`.

## A scoping decision

The two checkers, `code-reviewer` and `docs-checker`, get only `Read, Grep, Glob`. Their job is to look and report. If they could edit, a review could quietly turn into unrequested changes, and two agents running at the same time could edit the same file. `test-writer` is the only agent that can change anything. It gets `Edit` and `Write`, but its Bash access is limited to `npm test` / `node --test`, and its instructions keep it under `tests/` and forbid changing app code to make a test pass. Models follow the difficulty: `docs-checker` uses **Haiku**, because comparing a doc table with route handlers is mechanical and runs on every check. `code-reviewer` and `test-writer` use **Sonnet**, because finding real bugs and writing correct tests in the project's style need more reasoning.

## Parallel vs. sequential

The review and the docs check run **in parallel** because neither needs the other's output: they read the same code for different questions, and running them together halves the wait. The test writer runs **after** the review because it depends on it: its input is the reviewer's "Untested behaviour" list. Starting it earlier would mean guessing what to test. Writing tests is also the only step that changes files, so keeping it in its own step means nothing edits code while the read-only checks are still running.

## Checks done

- The repo's validator (`node .github/scripts/validate-plugin.js`) and `claude plugin validate .` both pass.
- The hook script was tested on its own: a valid file passes (exit 0), and a file with a syntax error is reported with exit code 2.
- Loading it with `--plugin-dir` against `course-api/` and installing it from the marketplace in a fresh Claude session need my own Claude login, so those are the steps for me to run on my Mac.
