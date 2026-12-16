---
description: Run the code-quality workflow on an Express API — parallel review + baseline, then tests for every finding, then one report.
argument-hint: "[api folder, default: course-api]"
---

Run the **api-quality** workflow on the API in `$ARGUMENTS` (if empty, use `course-api`). Call that folder API below. You are the orchestrator: delegate the work, keep your own context light, and pass results between steps.

## Step 1 — in parallel (independent work, start all three at once)
Send these in **one message** so they run together:
- **A.** `api-quality:api-reviewer` subagent: review `API/routes/` against `API/CLAUDE.md` and the `api-quality:review-checklist` skill. Return its FINDINGS list.
- **B.** `api-quality:api-reviewer` subagent: review `API/db/` and `API/server.js` the same way. Return its FINDINGS list.
- **C.** Yourself, with Bash, from inside API: run `npm test` and `npm run lint`. Note the baseline only: tests passing / total, lint errors count.

None of these needs another's result, so do not wait between them.

## Step 2 — dependent (waits for A and B)
When A and B are both back, merge their findings into one list, drop duplicates, and split them: `[request]` findings go to the test writer; `[code]` findings (conventions, module boundaries, in-process risks) are kept for the report only, because no request can show them. If there are no `[request]` findings, skip to Step 3.

Then give the merged list to the `api-quality:test-writer` subagent: one test per finding, in API's `tests/` folder, asserting the expected behaviour; run `npm test`. This step must come after Step 1, because the tests are written **from** the review findings.

## Step 3 — report (waits for everything)
Reply with one short report and nothing else:

```
API QUALITY CHECK — <API>
Baseline: tests <x>/<y> passing · lint <n> errors
Findings: <n> (<high> high · <medium> medium · <low> low) · <r> request · <c> code-only
New tests: <n> added · <passing> pass · <failing> fail (failing = bug proved)
Next: <the one fix you would do first, and why>
```

Do not fix application code in this workflow. Fixing comes after a human has read the report.
