# code-quality-kit notes

## What the plugin does

It checks your uncommitted changes before they can be committed.

| Piece | Name | Job |
|---|---|---|
| Command | `/code-quality-kit:check` | Runs the whole workflow and gives a **Ready** or **Needs work** verdict |
| Agent | `code-reviewer` | Reviews the changes; told never to edit files |
| Agent | `unit-tester` | Writes and runs tests; told to change test files only |
| Skill | `review-rubric` | Defines High, Medium and Low findings and the report format |
| Hook | `quality-gate.js` | Blocks `git add` and `git commit` until the current changes have passed the check |

The hook is a guard rail against committing unchecked work by accident. It reads the command
Claude is about to run, so it is not a security boundary and does not cover git run outside Claude Code.

## Install

The plugin lives at the repository root. From there, in Claude Code:

```
/plugin marketplace add ./
/plugin install code-quality-kit@code-quality-kit
```

## A scoping decision: the reviewer is read-only

`code-reviewer` gets only `Read`, `Grep` and `Glob`. `unit-tester` also gets `Edit`, `Write` and `Bash`.

**Why:** the reviewer judges the code, so it should not be able to change what it is judging.
Its tool list enforces that. Fixes happen only after you approve them.

**Trade-off:** without `Bash` the reviewer cannot run `git` or lint, so the command collects that
output and passes it in. The tester staying out of source files still rests on its instructions.

## Parallel and sequential steps

**First: collect the changes.** The command gathers `git status`, the diffs and lint results, because
the reviewer needs them and cannot run commands.

**In parallel: review and tests.** Neither needs the other's output, so running them together saves
time. It also keeps the two opinions independent, which makes it meaningful when a failing test and a
review finding agree. The one overlap is that the tester may add test files during the review, so the
reviewer is told to treat tests as secondary.

**Then in sequence: everything after that.**

1. **Combine the results** only once both agents finish, because cross-checking needs both reports.
2. **Unlock git** only after a **Ready** verdict.
3. **Apply fixes** only after a **Needs work** verdict and your approval.
4. **Run tests and lint again, then review again,** because both must see the fixed code before git is unlocked.
