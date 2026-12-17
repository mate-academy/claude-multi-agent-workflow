# Notes: api-quality plugin

## What it does

`api-quality` is a Claude Code plugin with a code-quality workflow for an Express API. It was built and tested against `course-api/` in this repo.

| Part | Name | Job |
| --- | --- | --- |
| Subagent | `api-quality:api-reviewer` | Read-only review for bugs, missing validation, broken conventions and security problems. Returns findings plus a concrete "Untested behaviour" list. |
| Subagent | `api-quality:test-writer` | Writes `node:test` + `supertest` tests for the listed gaps, runs `npm test` until it passes, and marks real app bugs as `todo` instead of changing app code. |
| Command | `/api-quality:review [scope]` | Runs the workflow: review and lint, then tests, then one combined report with a verdict. |
| Skill | `api-quality:api-endpoint` | Checklist for adding or changing an endpoint (router layout, status codes, error shape, store access). It uses the same rules the reviewer checks. |
| Hook | `PostToolUse` on `Write\|Edit\|MultiEdit` | Runs the project's own ESLint on any JS file Claude just edited. On lint errors it exits 2, so Claude sees them and fixes them straight away. It skips quietly when the file isn't JS or ESLint isn't installed. |

## Install

From inside Claude Code:

```
/plugin marketplace add tobywipebookcode/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

To try it from a local checkout without installing, run this from the repo root:

```
claude --plugin-dir .
```

Then, in an Express project (for example `course-api/`, after `npm install`), run `/api-quality:review` or `/api-quality:review routes/users.js`.

## Scoping decision: the reviewer is read-only and runs on Opus

`api-reviewer` gets only `Read, Grep, Glob` and runs on `opus`.

- **Read-only tools.** A reviewer that can edit tends to "just fix" what it finds, and then its report no longer describes the code the user wrote. Without `Write`, `Edit` or `Bash`, it can't change files or run commands, so the review is safe to run on any branch at any time, including in parallel with other work. `Grep` is kept on purpose: the instructions tell it to check a suspicion across the codebase before reporting it, which cuts down false positives.
- **Opus.** Review is the hardest reasoning in the workflow. It has to spot subtle bugs, such as comparing a string `req.params.id` with a numeric id or a missing `return` after `res.send`, and judge how severe each one is. Everything after it depends on that report, so a missed bug or a vague "Untested behaviour" item makes every later step worse. The better model is worth it here.

`test-writer` is the opposite. It needs `Write`, `Edit` and `Bash` to create test files and run `npm test`, so its body limits Bash to `npm test` and `npm run lint` and forbids changing application code. It runs on `sonnet` because its work is narrower: it follows an existing test style and covers a list it's given, then repeats run-and-fix up to three times. That's well within Sonnet's ability, and faster and cheaper over several rounds.

## Orchestration: what runs in parallel and what runs in sequence

`/api-quality:review` has three steps:

1. **Review and lint run in parallel.** The `api-reviewer` subagent and `npm run lint` don't use each other's output. Both only read the code, so neither can change what the other sees. Running them together means the step takes as long as the slower of the two, not both added up.
2. **Tests run after the review.** The `test-writer` subagent is given the reviewer's "Untested behaviour" list word for word, plus any high findings to turn into `todo` tests. It can't start until that list exists, so this step waits for Step 1. Writing tests first and reviewing later would mean the tests guess at gaps instead of covering the ones the review found. It would also mean the reviewer reads a codebase that is changing underneath it.
3. **The report comes last.** It combines all three results into one verdict ("Needs changes" for any high finding, lint error, failing test or confirmed bug), so it needs every earlier step to have finished.

In short: steps that only read the code and don't need each other's results run in parallel. A step that uses another step's output, or changes files, runs after it.
