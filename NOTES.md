# Notes

## What the plugin does

`code-quality` reviews code, writes tests that prove what the review found, and helps fix it.

| Piece | What it does |
|---|---|
| `/code-quality:check [files or folder]` | Runs the whole workflow: two reviews, then tests, then one summary |
| `code-quality:code-reviewer` | Read-only subagent that reports bugs and broken conventions |
| `code-quality:test-writer` | Subagent that writes missing tests and runs them |
| `/code-quality:fix-findings` | Skill for fixing what the review or the failing tests exposed |
| Lint hook | Runs the project's own ESLint on each JavaScript or TypeScript file Claude edits |

`check` never fixes source code. If a new test exposes a bug, it stays failing until you fix the bug, with `fix-findings` or by hand.

## How to install it

In Claude Code:

```
/plugin marketplace add heshanviraj/claude-multi-agent-workflow
/plugin install code-quality@heshanviraj-plugins
```

Run `/reload-plugins` or start a new session, then try `/code-quality:check` in a project. The lint hook needs `node` on your PATH, and does nothing in projects without ESLint.

## Scoping decision: the reviewer can't change anything

`code-reviewer` gets only `Read, Grep, Glob`.

**Why:** a reviewer's job is to report problems, and one that can edit may start fixing them instead. That would change the code while the other reviewer is still reading it, and hide the bug before a test has proved it. Leaving out the edit tools makes this a hard limit, where an instruction in the prompt is only a request. I saw the difference while testing `test-writer`: it has Bash, and an early version wrote tests through the shell even though its prompt said not to. I had to make that rule more explicit.

Bash is left out for the same reason, since a shell can write files too.

**The cost:** without Bash, the reviewer can't run `git diff` or reproduce a bug. The `check` command makes up for this by telling the reviewers what changed, and by having `test-writer` confirm their findings with real tests.

## Orchestration decision: what runs in parallel and what waits

```
settle scope ─┬─> code-reviewer (behaviour) ─┬─> merge findings ─> test-writer ─> summary
              └─> code-reviewer (contract)  ─┘
```

**The two reviews run in parallel** because neither needs the other's result. One looks for wrong behaviour, such as crashes and missing validation. The other compares the code with its docs and conventions. Both are read-only, so they can't interfere with each other, and the wait is only as long as the slower review. Starting them separately also keeps one from being swayed by the other's conclusions.

**The merge waits for both reviews** because the two often find the same bug. Merging first means `test-writer` gets one list without duplicates.

**`test-writer` runs after the merge** because the findings are its input: they tell it which behaviour to test first. Started earlier, it would have to guess what matters. It is also the only step that edits files, so running it alone means nothing changes while the reviewers are reading.

**The cost:** two reviews use more tokens than one, and on a small file they can overlap heavily. In one test run, both found the same three problems. I kept both because agreement adds confidence, and on larger changes the separate focuses should cover more.
