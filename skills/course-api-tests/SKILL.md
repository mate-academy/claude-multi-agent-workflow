---
name: course-api-tests
description: Use when writing or changing tests for the course Express API (course-api/), e.g. "add a test for ...", "test the DELETE endpoint", "why is this test flaky?". Covers the test runner, file layout, store reset and what every endpoint test must cover.
---

# Tests in the course API

- **Runner:** Node's built-in `node:test` with `node:assert`. Run with `npm test` inside `course-api/`. No Jest, no Mocha, no extra test libraries.
- **HTTP:** use `supertest` against the exported app: `const app = require('../server');` then `await request(app).get('/users')`. Never start a real server or listen on a port in tests.
- **Clean state:** every test file starts with `test.beforeEach(() => store.reset());` so each test begins from the seed data (Ada and Alan, ids 1 and 2).
- **Layout:** one file per resource in `tests/` (`tests/users.test.js`). Name tests as `'<METHOD> <path> <expected behaviour>'`, e.g. `'PUT /users/:id returns 404 for a missing user'`.
- **Coverage per endpoint:** at least the success case, the `400` case for bad or missing input, and the `404` case for a missing record. Assert both the status and the important part of the body (for errors, `res.body.error`).
- **Don't** change application code inside a test task; if a test exposes a bug, leave it failing and report it.
