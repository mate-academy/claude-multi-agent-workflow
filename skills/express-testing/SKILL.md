---
name: express-testing
description: Use when writing, reviewing, or improving tests for an Express API, such as adding supertest route tests, checking status codes and error response shapes, covering validation errors and missing records, or fixing flaky or dependent tests. Encodes the testing conventions used in course-api/tests/.
---

# Express API testing conventions

These are the conventions used by the tests in `course-api/tests/` (for example `users.test.js`). Match them when you add or change tests.

## Tooling

- **Test runner:** Node.js built-in runner, `require('node:test')`. Run with `npm test` (which runs `node --test`) from `course-api/`.
- **Assertions:** Node.js built-in `require('node:assert')`, for example `assert.equal` and `assert.ok`. Do not add Jest, Mocha, or Chai.
- **HTTP:** `supertest`, called with the exported app: `request(app).get('/users')`. Import the app with `require('../server')`. It does not open a port when imported.
- **Files:** one `*.test.js` file per resource in `course-api/tests/`, for example `users.test.js`. Use CommonJS (`require`), not ES modules.

## Test structure

Start each file with the same imports and a reset hook:

```js
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());
```

- **Reset the data store before each test** with `store.reset()`, so every test starts from the seed data (two users, ids 1 and 2).
- Write flat tests named `METHOD /path does something`, for example `PUT /users/:id returns 404 for a missing user`.
- Use `async` tests and `await` the request.

## What to cover for each endpoint

1. **Successful requests:** the expected status (`200`, `201`) and the response body.
2. **Validation errors:** missing or bad input returns `400`.
3. **Missing records:** an unknown id returns `404`.
4. **Documented response shapes:** success bodies match `docs/api.md`, and error bodies are JSON in the shape `{ "error": "message" }`. Assert the `error` field, not only the status code.

Example:

```js
test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'No Email' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});
```

## Keep tests independent and production code untouched

- Each test must pass on its own and in any order. Never rely on data created by another test, and never share mutable state between tests.
- Create what a test needs inside that test, through the API or `store`.
- Tests describe the documented behavior. Do not change production code (`server.js`, `routes/`, `db/`) just to make a test easier or to make it pass. If a test exposes a real bug, report the bug and leave the test asserting the correct behavior.
- Do not weaken, skip, or delete a failing test to get a green run.
- Check the result by running `npm test` and `npm run lint` from `course-api/`, and report what they actually print.
