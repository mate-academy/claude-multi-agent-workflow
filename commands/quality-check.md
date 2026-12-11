---
description: Run a multi-agent code quality workflow on course-api/ (parallel review and coverage analysis, then test writing, then npm test and lint)
allowed-tools: Task, Skill, Read, Grep, Glob, Bash(npm test:*), Bash(npm run lint:*), Bash(cd:*)
---

Run the code quality workflow on the Express API in `course-api/`. Follow the stages in order. Use the subagents by their exact namespaced names.

## Stage 1 — Parallel analysis (independent work)

The two analyses do not depend on each other, so start both in the same step. Send both subagent calls together in a single message, and do not wait for one to finish before launching the other.

- Launch `code-quality:code-reviewer` to review the API source code in `course-api/` (`server.js`, `routes/`, `db/`). Ask for findings with severity, file location, explanation, and recommended fix.
- Launch `code-quality:test-writer` in **analysis mode** to compare the existing tests in `course-api/tests/` with the routes and the data store. Ask it to return the covered behavior and the coverage gaps, and to modify no files.

Neither agent may modify any file in this stage. Wait until both have completed and keep both complete results.

## Stage 2 — Dependent implementation (needs both Stage 1 results)

Only after both Stage 1 agents have finished, launch `code-quality:test-writer` in **implementation mode**. This step depends on both results, so do not start it earlier.

Before launching it, load the testing conventions yourself: invoke the `Skill` tool with `code-quality:express-testing` and read the instructions it returns. The subagent has no `Skill` tool, so you must pass the relevant conventions to it. In its prompt, include a section titled `Testing conventions (from code-quality:express-testing)` that restates the tooling (node:test, node:assert, supertest, CommonJS), the test structure (imports, `test.beforeEach(() => store.reset())`, flat `METHOD /path does something` names), what to cover per endpoint (success, 400 validation, 404 missing record, `{ "error": "message" }` shape asserted on the `error` field), and the independence rules (no shared state, never weaken or skip failing tests, no production code changes). If the skill cannot be loaded, say so in the final report instead of continuing silently.

In its prompt, also include the actual output of Stage 1: the full list of review findings from `code-quality:code-reviewer` and the full list of coverage gaps from `code-quality:test-writer`. Do not summarize them away or invent findings that were not returned.

Ask it to write or update the relevant tests only under `course-api/tests/`, following the existing test conventions, and not to modify production code. Wait for it to complete, and keep its list of changed files and added scenarios.

## Stage 3 — Verification (run by you, not a subagent)

After Stage 2 has finished, run these yourself from the `course-api/` directory, using the scripts defined in its `package.json`:

1. `npm test`
2. `npm run lint`

Run them one after the other and report the actual results, including failures and the relevant error output. If a test fails, do not fix production code and do not weaken, skip, or delete tests to make them pass. A failing test may be correct, because it can expose a bug found in the review. Report it as it is.

## Stage 4 — Final report

Write the final report with these sections:

1. **Review findings:** the findings from `code-quality:code-reviewer`, ordered by severity.
2. **Coverage gaps:** the gaps found in analysis mode.
3. **Changed test files:** the files and test scenarios added or changed in Stage 2, and anything left uncovered.
4. **Verification results:** the actual outcome of `npm test` and `npm run lint` (pass or fail, counts, and the failing test or lint messages).
5. **Recommendations:** suggested next steps, such as fixes for review findings or for failing tests.

Keep the report honest. Treat as **confirmed** only what a subagent returned or a command actually printed, and label everything else, such as suggested fixes, as a **recommendation**. If a stage did not run or a command could not run, say so instead of assuming a result.
