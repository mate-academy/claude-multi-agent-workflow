# Notes

## What it does and how to install it

`quality-gate` checks changes before they are committed or merged: one agent hunts for bugs, another reviews quality, and a third proves the bugs with tests. One hook lints each file Claude edits; another, once a project opts in, runs the tests before Claude finishes.

```
/plugin marketplace add AlucardYagamiGame/claude-multi-agent-workflow
/plugin install quality-gate@quality-gate-marketplace
```

## A scoping decision

`bug-hunter` has only `Read`, `Grep` and `Glob`, and runs on Opus.

Read-only, because a finder that can also edit tends to "fix" what it suspects, which hides whether the bug was real and changes code nobody asked it to change. With no `Bash` it cannot run `git diff`, so the `check` command collects the diff once and passes it in.

Opus, because finding a bug means following behaviour across files and then trying to disprove the finding. That is the hardest reasoning in the workflow. Review and test writing follow visible patterns in the project, so they use Sonnet.

## Parallel and sequential steps

`bug-hunter` and `code-reviewer` run **in parallel**: both read the same code, neither changes it, and neither needs the other's answer.

`test-writer` runs **after** them because its input is their output: the bugs to reproduce and the behaviour that lacks tests. Running it alongside them would mean testing guesses of its own, and it would be writing files while the others were still reading.
