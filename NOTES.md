# Notes

## What the plugin does

`api-quality` checks a Node/Express API with one command, `/api-quality:quality-check`. It reviews the code, finds endpoint cases without tests, writes those tests, and reports any bugs. It also has a skill with API testing patterns and a hook that lints JavaScript files after each edit.

## How to install it

```
/plugin marketplace add TGSoft78/claude-multi-agent-workflow
/plugin install api-quality@tgsoft-plugins
```

To try it from a clone without installing, run `claude --plugin-dir .` in the repo root.

## Scoping decision: the reviewer cannot edit

`code-reviewer` only has `Read, Grep, Glob`. A reviewer that can edit tends to fix what it finds, and then the user gets a changed codebase instead of a list to decide on. Without write tools or Bash, that cannot happen, whatever the prompt says. It also makes it safe to run next to another agent, because neither can change files the other is reading.

The models follow the difficulty of each job:

- `code-reviewer` uses Opus, because tracing a bug through several files needs the most reasoning.
- `test-gap-finder` uses Haiku, because matching branches to tests is mostly a checklist.
- `test-writer` uses Sonnet, because it writes routine code from a clear list. It is the only agent with `Edit`, `Write` and `Bash`, since it has to run the tests it writes.

One limit: `tools` cannot restrict `test-writer` to the test folder. Its prompt sets that rule, and the last workflow step checks it with `git status`.

## Orchestration decision: what runs in parallel and what waits

**Parallel:** `code-reviewer` and `test-gap-finder` read the same code but answer different questions. Neither needs the other's result and neither writes files, so running them together saves time without any risk of conflict.

**In sequence:** `test-writer` needs both results. The gaps tell it which cases are untested, and the review tells it which behaviour is probably wrong. If it started earlier, it would have to guess, and it could write tests that lock in a bug the reviewer was about to report.

The final check comes last because it runs the tests that `test-writer` has just added. The main session does it, so the reported result does not rest only on the agent that wrote the tests.
