# Notes

## What the plugin does

`code-quality` reviews code, finds behaviour that no test covers, and writes the missing tests. One command, `/code-quality:check [file or folder]`, runs three subagents as a workflow. The plugin also has a skill with a checklist for testing API routes, and a hook that runs the project's own ESLint on every JavaScript or TypeScript file Claude edits.

It never fixes source code or commits. It reports what it found and asks what you want fixed.

## How to install it

In Claude Code:

```
/plugin marketplace add cheatlex/claude-multi-agent-workflow
/plugin install code-quality@cheatlex-plugins
```

Then start a new session and run `/code-quality:check` in any project. The hook needs Node.js, and only acts in projects with ESLint installed and an `eslint.config.*` file.

## Scoping decision: the reviewer cannot edit

`code-reviewer` only has `Read`, `Grep` and `Glob`. A reviewer that can edit tends to fix what it finds, and then the findings are mixed up with changes nobody asked for. Without `Edit`, `Write` and `Bash` it can only report, so the user decides what gets fixed.

The cost is that it cannot run code to prove a bug. Its instructions make up for that: it must trace a concrete input to the wrong result, or drop the finding. `test-writer` can run code, and confirms the reported bugs with tests.

Only `test-writer` can write. Tools cannot be limited to certain folders in its `tools` line, so "test files only" is an instruction, and the command checks it afterwards with `git status`.

The models follow the same thinking. Listing untested behaviour is mostly matching, so `test-gap-finder` runs on Haiku. Reviewing and writing tests take more judgement, so those two run on Sonnet.

## Orchestration decision: what runs in parallel

**In parallel:** `code-reviewer` and `test-gap-finder`. Both only read, and neither needs the other's result, so they cannot get in each other's way, and waiting for one before starting the other would only take longer.

**In sequence:** `test-writer` waits for both. It needs the gaps to know what to test, and the bugs to know which behaviour is wrong. Without the review it could write a test that locks in a bug as the expected result. It also cannot see the other subagents' reports, so the command merges them and passes them on.

**Last:** the main session runs the tests and linter itself, because the result only means something once the tests are written, and it should not rest on the subagent's own report.
