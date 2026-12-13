---
name: express-tests
description: How to write or fix tests for an Express endpoint in this API (node:test + node:assert + supertest, status-code checks for 200/201/400/404). Use when asked to write, add, extend or fix tests for a route or endpoint in course-api/tests.
---
# Writing tests for this Express API

Tests live in `<api folder>/tests/<resource>.test.js` and run with `npm test` (which is `node --test`). Follow the existing `users.test.js`.

## Setup
- Runner and assertions: `node:test` and `node:assert` — not Jest or Mocha.
- HTTP: `supertest`, always against the exported app: `request(app).get('/users')`. Never call `app.listen` in a test; `server.js` only listens when run directly.
- Imports at the top:
  ```js
  const test = require('node:test');
  const assert = require('node:assert');
  const request = require('supertest');
  const app = require('../server');
  const store = require('../db/store');
  ```
- Reset data before every test so tests are independent: `test.beforeEach(() => store.reset());`. The seeded data has two users (ids 1 and 2).

## Structure
- One flat `test('METHOD /path <what happens>', async () => { ... })` per case; no nesting needed.
- Name tests after the endpoint and outcome, e.g. `'GET /users/:id returns 404 for a missing user'`.
- Send bodies with `.send({ ... })`.

## What to assert
- Always assert the status code first: `assert.equal(res.status, 404);`
- Cover for each endpoint: the success case (200, or 201 for create), `400` when required input is missing, `404` when the id does not exist.
- For success, assert the key fields of `res.body`; for errors the body is `{ error: '...' }`, so `assert.ok(res.body.error)`.

## Run
`cd course-api && npm test`. A failing test caused by a real bug in a route should be reported, not hidden by changing the expectation.
