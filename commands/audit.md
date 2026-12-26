---
description: Run a multi-agent workflow with parallel inspection followed by a dependent patch step.
---

Run the `api-qa-kit` workflow on the API codebase:

1. Parallel step (run simultaneously):
   - Launch `api-reviewer` to audit route handlers, status codes, and validation.
   - Inspect existing tests/docs in the API directory to map endpoints and conventions.
2. Dependent step (wait for step 1 to finish):
   - Pass the `api-reviewer` findings to `api-fixer` and apply only high-value, scoped fixes.
3. Final output:
   - Present a short summary of findings, applied edits, and remaining risks.