# NOTES

## What it does and how to install
`code-quality` reviews the Express API in `course-api/`, runs lint and tests, then writes tests for the gaps found.
It ships two subagents (`code-reviewer`, `test-writer`), the `/code-quality:quality-check` command, an
`api-conventions` skill and a hook that lints `.js` files after every edit.

Install:
```
/plugin marketplace add <your-github-user>/<your-repo>
/plugin install code-quality@code-quality-marketplace
```

## Scoping decision
`code-reviewer` only gets `Read, Grep, Glob`: a reviewer must never change the code it judges, and without
Write/Edit/Bash this is enforced by the tool list, not just by the prompt. It runs on `opus` because
finding subtle bugs is the hardest job in the workflow. `test-writer` needs `Write, Edit, Bash` (to create and run
tests) but runs on the cheaper `sonnet`, because writing tests that copy existing patterns is more mechanical.

## Parallel vs. sequential
Step 1 runs two reviewers (`routes/`, `db/`), `npm run lint` and `npm test` in parallel: none of them depends on
another's output and none writes files, so running together is safe and faster. Step 2 (`test-writer`) runs
only after Step 1, because it needs the reviewers' "untested behaviour" lists and the test results to know
what to write. Step 3 re-runs the tests sequentially, because it must see the files `test-writer` just created.
