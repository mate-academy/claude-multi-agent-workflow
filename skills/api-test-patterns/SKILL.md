---
name: api-test-patterns
description: Patterns for testing Express endpoints with node:test and supertest. Use when writing, extending or reviewing tests for API routes, status codes, input validation or error responses.
---

# API test patterns

The project's existing tests and `CLAUDE.md` take priority over anything here.

## Structure

- One test file per resource, such as `tests/users.test.js`.
- Import the app and pass it to supertest. Never open a port.
- Reset shared state before each test, so that tests pass in any order.
- Name each test after the request and its result: `POST /users returns 400 when email is missing`.

```js
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
  assert.equal(store.listUsers().length, 2);
});
```

## Cases to cover for each endpoint

| Case | Assert |
|---|---|
| Success | Status and the full body |
| Each required field missing | `400` and the error body |
| Unknown id | `404` and the error body |
| Partial update | The changed field, and that the others are unchanged |
| Any write | A follow-up read returns the new state |
| Any rejected write | The stored data is unchanged |

## Avoid

- Asserting only the status when the body matters too.
- Exact checks on values that vary, such as `uptime`. Check the type instead.
- Several unrelated requests in one test.
