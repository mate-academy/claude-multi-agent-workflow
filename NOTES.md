# Notes

## What the plugin does

`code-quality` checks a Node.js project with one command. `/code-quality:quality-check <path>` reviews the code, finds behaviour that has no test, writes the missing tests, and reports the results. It never fixes the source code itself. Bugs are reported, and their tests are marked `todo`.

It also includes a checklist skill for Express routes (`express-route-checklist`) and a hook that lints each JavaScript file Claude edits.

## How to install it

In a Claude Code session:

```
/plugin marketplace add rodriguezbc/claude-multi-agent-workflow
/plugin install code-quality@rodriguezbc-plugins
```

Then run `/code-quality:quality-check course-api` from a clone of this repo, after `npm install` in `course-api/`.

## Scoping decision: the reviewer cannot edit

`code-reviewer` only gets `Read`, `Grep`, and `Glob`. A reviewer that can edit tends to fix what it finds, and then the user has a changed codebase instead of a list of problems to decide on. Leaving out `Edit`, `Write`, and `Bash` makes "report, don't change" a real limit and not just a request in the prompt. It also makes it safe to run at the same time as another agent.

The models follow the difficulty of each job:

| Agent | Model | Why |
| --- | --- | --- |
| `code-reviewer` | opus | Subtle bugs need the most judgement |
| `test-gap-finder` | haiku | Mostly matching routes and branches to existing tests |
| `test-writer` | sonnet | Needs solid coding, but works from a clear list |

`test-writer` is the only agent with `Edit`, `Write`, and `Bash`, because it has to create tests and run them. Its limit to test files is an instruction, not something the `tools` line can enforce.

## Orchestration decision: what runs in parallel and what waits

1. **Parallel: `code-reviewer` and `test-gap-finder`.** Neither needs the other's result, and both are read-only, so they cannot conflict. Running them together takes as long as the slower one, not the sum of both.
2. **In sequence: `test-writer`.** It works from both reports. The gaps tell it what to cover, and the findings tell it which bugs need a test for the correct behaviour. Starting early would mean guessing, or missing half of its input.
3. **Last: the report.** It needs the real test results, so it can only come after the tests have run.

Subagents cannot see each other's output, so the command tells the main session to copy both reports into the `test-writer` prompt.

## What testing showed

- With `claude --plugin-dir .`, this whole repo counts as plugin files, so Claude Code asks for approval before each edit in `course-api/`. The installed plugin does not have this problem in other projects.
- An early version of `test-writer` tried to write tests through Bash, which skips the lint hook. Its instructions now require `Edit` or `Write`.
