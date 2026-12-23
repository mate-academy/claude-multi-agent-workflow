---
name: api-test-style
description: House style for testing the Express API in course-api with node:test and supertest. Use when writing, fixing or reviewing tests for a route, or when asked how tests in this project should look.
---

# API test style

Tests live in `course-api/tests/`, one file per resource (`users.test.js` for `routes/users.js`). Run them with `node --test course-api/tests/` from the repo root, or `npm test` inside `course-api/`.

## Shape of a test file

```js
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});
```

## Rules

- **Reset state:** call `store.reset()` in `test.beforeEach` so every test starts from the two seeded users (ids 1 and 2).
- **Import the app, don't start it:** `require('../server')` gives the app without opening a port. Never call `listen` in a test.
- **One behaviour per test:** name it `METHOD /path <does what>`, e.g. `POST /users returns 400 without an email`.
- **Check status and body:** assert the status code, then the body. Errors must have the shape `{ "error": "message" }`.
- **Cover every branch a route promises:** success, `400` for bad input, `404` for a missing record. `docs/api.md` lists them.
- **Known bugs:** if a test shows a real bug that isn't fixed yet, keep it and mark it `test('...', { todo: 'bug: <what>' }, async () => { ... })` so the suite stays green and the bug stays visible.
- **No new dependencies:** use `node:test`, `node:assert` and `supertest` only.
