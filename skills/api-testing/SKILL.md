---
name: api-testing
description: Use when writing or reviewing regression tests for the course Express API, especially its user CRUD routes.
---

# API testing

Use the existing Node.js test runner and Supertest patterns in
`course-api/tests/`.

## Workflow

1. Read the route, store, and nearby tests before proposing a test.
2. Run `npm test` from `course-api/` to establish the current baseline.
3. Test externally observable HTTP behavior: status code, response body, and
   relevant state changes. Cover validation failures and missing resources
   when they are part of the changed behavior.
4. Use `store.reset()` through the existing `test.beforeEach` setup so tests
   remain independent.
5. Add the smallest test that fails for the confirmed regression, then rerun
   the suite. Report the exact command and outcome; never claim an unrun test
   passed.

Follow the route's established contract. Do not invent validation rules or
change unrelated behavior to satisfy a test.
