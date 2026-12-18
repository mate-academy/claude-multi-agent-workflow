---
name: api-tests
description: Conventions for writing tests for a Node.js Express API with node:test and supertest. Use when adding, fixing, or reviewing tests for routes — "write a test for this endpoint", "cover the 404 case", "why is this test flaky".
---

# Writing API tests

Use these rules when you write or review tests for an Express API. If the project's `CLAUDE.md` or existing tests disagree, follow the project.

## Setup

- Use the runner the project already uses (`node:test` + `node:assert`, run with `npm test`). Do not add Jest, Mocha, or other dependencies.
- Import the app, not a running server: `const app = require('../server')`, then `request(app)` from `supertest`. The app must not call `listen()` when required.
- Reset shared state before each test: `test.beforeEach(() => store.reset())`. Never let one test depend on another's data.

## One behaviour per test

- Name the test after the behaviour: `'POST /users returns 400 when email is missing'`.
- For each route, cover:
  1. the happy path — status code and the important body fields;
  2. bad input — `400` and the error body;
  3. a missing record — `404` and the error body.
- Assert the status first, then the body.

## Error responses

- Assert the error shape the project uses, for example `{ "error": "message" }`:
  `assert.equal(typeof res.body.error, 'string')`.
- Do not assert the exact message text unless the message is part of the API contract.

## Checking writes

- After a `POST`, `PUT`, or `DELETE`, read the record back (through the API or the store) to prove the change happened.

## When a test fails

- First check that the test is right. If it is, the test has found a bug: keep the test and report the bug. Do not weaken the assertion to make it pass.
