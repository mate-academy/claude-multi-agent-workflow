# code-quality plugin

## What it does

It checks the quality of a small Express API (built and tested against `course-api/`).

| Component | Name | Purpose |
|---|---|---|
| Command | `/code-quality:quality-check [folder]` | Reviews the project, then writes tests for what the reviews found. The folder defaults to `course-api/`. |
| Subagent | `code-reviewer` | Finds bugs and untested behaviour. Read-only. |
| Subagent | `test-writer` | Writes tests and runs them. |
| Skill | `code-quality:api-endpoint` | Checklist for adding, changing or removing an endpoint: route, store, validation, tests, docs. |
| Hook | `PostToolUse` on `Edit\|Write` | Runs the project's ESLint on the edited JavaScript file and sends errors back to Claude. |

## Install

In a Claude Code session:

```
/plugin marketplace add dima-io/claude-multi-agent-workflow
/plugin install code-quality@dmytro-plugins
/reload-plugins
```

Run `npm install` in `course-api/` first. Without the dependencies the tests cannot run, and the hook skips linting without a message.

To try local changes without installing, start `claude --plugin-dir .` from the repo root.

## Scoping decision: the reviewer cannot change anything

`code-reviewer` gets only `Read`, `Grep` and `Glob`, and runs on `opus`.

- Its job is to report. Without `Edit`, `Write` or `Bash` it cannot "fix" what it was asked to judge, and two reviewers running at once cannot interfere with each other.
- Finding bugs takes more judgement than writing a test for a case that is already described, so the reviewer gets the stronger model and `test-writer` runs on `sonnet`.

`test-writer` needs `Edit`, `Write` and `Bash` to add tests and run them. Its limits (change only `tests/`, use `Bash` only for tests and lint) are instructions in its prompt, not enforced by the tool list.

## Orchestration decision: reviews in parallel, tests after them

1. **Parallel:** two `code-reviewer` runs, one on correctness and one on test coverage and API docs. Neither needs the other's result and neither changes files, so running them together only saves time.
2. **Sequential:** one `test-writer` run, after both reviews return. Its input is the merged list of findings. Started earlier, it would have nothing to work from. Merging first also avoids duplicate tests.
3. **Report:** the command summarises the findings and test results. It does not fix application code without asking.
