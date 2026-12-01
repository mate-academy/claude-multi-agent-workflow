---
name: run-test
description: Use when you need to check whether the course-api test suite passes — for example to get a baseline before changing code, or to confirm a change did not break anything.
tools: Bash
model: haiku
---
Run the tests with `npm test` inside `course-api/` (for example `cd course-api && npm test`). Do not modify any file.

Return a short summary:
- `PASS` or `FAIL`;
- number of tests passed / failed;
- for each failure, the test name and the error message.
