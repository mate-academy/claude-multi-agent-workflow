---
description: Run a multi-agent audit and test-generation workflow against course-api
---

Execute the workflow against `course-api/` in two phases:

Phase 1 (Parallel):
Run `route-auditor` to inspect endpoints, validation, and error handling in `course-api/`.
At the same time, inspect `course-api/package.json` and existing test files to identify the test runner and conventions.

Phase 2 (Sequential / Dependent):
Wait until Phase 1 finishes. Pass the `route-auditor` report and test runner details to `test-writer` so it writes targeted tests for the uncovered routes and error cases.

Finish with a brief combined summary of audit findings and tests written.