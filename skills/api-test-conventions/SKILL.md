---
name: api-test-conventions
description: Use when writing or changing tests for the Express API in course-api/ — test file placement, node:test and supertest setup, store reset, test names and what each test must assert.
---

# Writing tests for the Express API in course-api/

Follow the conventions that already exist in `course-api/tests/`. Match the style of the existing test files.

## File placement

- One test file per resource: `course-api/tests/<resource>.test.js`, for example `users.test.js`.
- Add new tests to the existing file for that resource. Create a new file only for a new resource.

## Setup

```js
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());
```

- Import `app` from `../server`. Do not start the server with `listen`: `supertest` calls `app` directly.
- `store.reset()` before each test, so every test starts from the seed data.

## Writing a test

- One `test()` checks one scenario.
- Name it `'METHOD /path expected behaviour'`, for example `'GET /users/:id returns 404 for unknown id'`.
- Assert the status code first, then the key fields of the body.
- For errors, also assert the message: the body is always `{ "error": "<message>" }`.

```js
test('GET /users/:id returns 404 for unknown id', async () => {
  const res = await request(app).get('/users/999');

  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'User not found');
});
```

## Cases to cover for each endpoint

- success: 200 for reads, 201 for created records;
- 400 when the request body is invalid (endpoints that read `req.body`);
- 404 when the id does not exist (endpoints with `:id`).

## Running

Run tests from the API folder: `cd course-api && npm test`.
