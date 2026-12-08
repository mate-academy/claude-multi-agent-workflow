---
name: api-contract-check
description: Build a course-api route review checklist from the documented HTTP contract. Use when auditing status codes, invalid input, missing records, error shapes, or regression coverage in Express.
---

1. Identify route, method, and intended behavior from the request and course-api/docs/api.md.
2. Check success, malformed or missing input, not-found, and JSON error shape when applicable. Confirm data access goes through the store.
3. List the existing tests that cover each behavior, separate gaps from observed failures, and recommend the minimum additional cases.
4. Return a compact table: scenario, expected behavior, evidence, next check. Do not change production files or infer an undocumented API contract.
