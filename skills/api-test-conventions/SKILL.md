---
name: api-test-conventions
description: Use when writing, adding or fixing tests for this Express API's HTTP endpoints — for example "add tests for PUT /users/:id", "test the 400 case", "cover the health route", or when the test-writer subagent turns gaps into tests. Defines how API tests are structured here (node:test + supertest, store.reset, one status code per test). Not for non-HTTP unit tests or for changing route code.
---

# How API tests are written in this project

Follow this so new tests look like the existing ones in `tests/users.test.js` and stay reliable.

## File and setup
- One test file per resource: `tests/<resource>.test.js` (`users.test.js`, `health.test.js`).
- Use only the built-ins plus supertest, with no other test framework:
  ```js
  const test = require('node:test');
  const assert = require('node:assert');
  const request = require('supertest');
  const app = require('../server');
  const store = require('../db/store');

  test.beforeEach(() => store.reset());
  ```
- `store.reset()` in `beforeEach` is required whenever a test reads or writes users. It puts the seed data back (Ada = id 1, Alan = id 2, next id 3), so tests never depend on each other's order.
- Import `app` from `../server`, never start a listener, and never hardcode a port. Supertest drives the app directly.

## One behaviour per test
- Name tests `'<METHOD> <path> <expected outcome>'`, for example `'PUT /users/:id returns 400 when no fields are given'`.
- Each test asserts **the status code first**, then the part of the body that proves the behaviour:
  - success: the changed field(s), for example `assert.equal(res.body.name, 'Ada L.')`
  - `400` or `404`: the error shape, for example `assert.equal(typeof res.body.error, 'string')`
  - list: `assert.ok(Array.isArray(res.body))` and the expected length
- Cover each status code a route can return as its own test: success, `400` for each validation rule, and `404` for an unknown id (use `999`).

```js
test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(res.status, 400);
  assert.equal(typeof res.body.error, 'string');
});
```

## Before finishing
- Run `npm test` and `npm run lint` from the project folder. Both must pass, except for a test that *correctly* exposes a bug in the code. Report that test rather than weakening it.
- Never edit route or store code to make a test pass.
