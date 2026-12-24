---
description: Run a multi-agent quality audit and fix workflow against course-api.
---

Orchestrate the `api-quality` workflow on `course-api/`:

1. **Parallel step:** Run `code-reviewer` to inspect `routes/`, `db/`, and `tests/` for bugs and validation gaps, while in parallel inspecting the current test and lint baseline in `course-api/`.
2. **Dependent (sequential) step:** Wait for both parallel outputs to finish. If `code-reviewer` reports actionable defects or tests fail, pass those exact findings to `test-fixer` to apply the minimal fix and re-run verification.
3. **Final report:** Summarize what was found, what `test-fixer` changed, and the final pass/fail status.
