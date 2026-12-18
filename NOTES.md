# NOTES

## Install

1. Put the repo on GitHub, then in a Claude Code session run `/plugin marketplace add shafran-andriy/claude-multi-agent-workflow`.
2. Run `/plugin install code-quality-kit@code-quality-kit-marketplace`.
3. Check it loaded: `/quality-check` should appear as a command, and `/agents` should list `code-reviewer` and `test-fixer`.

For local development, run `claude --plugin-dir .` from the repo root instead.

## Scoping decision: why `code-reviewer` is read-only and on haiku

`code-reviewer` has `tools: Read, Grep, Glob`. It only needs to find code and compare it against written rules, so it cannot write, and it cannot run commands that might change the project. That lets the workflow send it into the review step with no risk of it editing files before the fixer has been told what to fix. Its model is haiku because its job is a fixed checklist: the rules are written down in `CLAUDE.md`, so it applies them rather than invents them. `test-fixer` is the only agent with `Edit` and `Write`, and it runs on sonnet because it must read a failure, reason about its cause, and choose a minimal change.

## Orchestration decision: why `/quality-check` runs in two steps

Step 1 runs the reviewer and the test-fixer in diagnose mode at the same time. They read the project and run its tests; neither depends on the other's output, so running them together saves time. Step 2 runs the test-fixer in fix mode, and it must wait for Step 1, because it needs the failure list and the review findings to know what to change. Running Step 2 first would edit code before anything is known to be wrong. The fixer's diagnose mode is what keeps Step 1 free of edits, so the parallel step is safe.

## Checks

The `PostToolUse` hook runs `node --check` on each edited `.js` file. It only checks syntax, not behavior, so it is fast and needs no installed dependencies. The tests and lint in `course-api/` cover behavior.
