# NOTES — api-quality plugin

## What it does

`api-quality` checks an Express API in one command. `/api-quality:check course-api` sends two read-only reviewers through the code while it runs the test suite and the linter for a baseline; then a test writer turns every finding into a test; then the command prints one short report (baseline, findings by severity, new tests passing / failing, the first fix to make). A skill holds the review checklist, and a hook lints every JavaScript file Claude writes or edits.

## How to install

From GitHub (the repo is its own marketplace):

```
/plugin marketplace add evabecvarova/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

From a local clone: `claude --plugin-dir .` in the repo root, then `/reload-plugins` after edits. Run `npm install` inside the API folder first, so the tests and the lint hook can run.

## Scoping decision — who gets which tools and model

- **`api-reviewer`: `Read, Grep, Glob` · `sonnet`.** Reviewing is judgement work — spotting that `Number("abc")` becomes `NaN`, or that a route returns the store's own array — so it gets the stronger model. It gets no Write, Edit or Bash on purpose: a reviewer that cannot change anything can safely run twice in parallel, can't "quietly fix" what it should report, and its findings stay an honest picture of the code as it is.
- **`test-writer`: `Read, Grep, Glob, Write, Edit, Bash` · `haiku`.** Its job is mechanical once the findings exist: copy the style of the existing tests, write one small test per finding, run `npm test`. A cheaper, faster model is enough, which keeps the workflow's cost down. It needs Write/Edit for test files and Bash only to run the suite; its instructions forbid touching application code, so a failing test stays as proof of a bug instead of being "fixed" away.

## Orchestration decision — what runs in parallel, what waits

- **Parallel (Step 1):** reviewer A (`routes/`), reviewer B (`db/` + `server.js`) and the test/lint baseline. None of them needs another's result, and they only read, so they cannot conflict. Running them together makes the slowest part of the workflow take the time of one review instead of three.
- **Sequential (Step 2):** the test writer waits for both reviewers, because its input *is* their merged findings — it has nothing to test until the review is done. Merging first also removes duplicates that two reviewers may both report, and splits findings into `[request]` (shown by one HTTP request → a test) and `[code]` (conventions, module boundaries, in-process risks → report only). Mentor review 16.12.: the first checklist mixed the two and called "store returns its own object" an API risk; an HTTP caller only gets a serialized copy, so it is now a low, in-process code finding.
- **Last (Step 3):** the report waits for everything, because it compares the baseline with the new test results.
- Fixing application code is deliberately left out: a person reads the report first, then decides what to fix.

## Tested

- `node .github/scripts/validate-plugin.js` and `claude plugin validate .` pass.
- `claude --plugin-dir .` loads `api-quality:api-reviewer`, `api-quality:test-writer`, `api-quality:check` and `api-quality:review-checklist`.
- Hook script, run by hand with hook-style input: a clean route file → silent (exit 0); a file with an ESLint warning or error → the problems go back to Claude (exit 2); a non-JS file or bad input → silent.
- Baseline on `course-api`: 5/5 tests passing, 0 lint problems.
- **Full run** of `/api-quality:check course-api` in `claude --plugin-dir .`: the baseline and both reviewers started together (reviews finished after 1 min 20 s and 1 min 33 s); only then did the test writer start (27 s). The orchestrator dropped one finding ("store objects returned by reference") because no HTTP request can show it — exactly the merge rule in Step 2. Report: 4 findings (1 high · 2 medium · 1 low), 4 new tests, all 4 failing = 4 bugs proved:
  - `POST /users` with malformed JSON → Express's default HTML error instead of `400 { "error": … }` (high)
  - `POST /users` with a duplicate e-mail → accepted
  - `POST /users` with a non-string name / e-mail → accepted
  - `POST /users` with a whitespace-only name → accepted
- The generated tests were not committed, so `course-api`'s own suite stays green; they are reproduced by running the command again.
