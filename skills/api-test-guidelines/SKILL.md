---
name: api-test-guidelines
description: Testing rules for the course Express API (node:test, supertest, in-memory store). Use when writing, reviewing, or running tests for course-api endpoints or routes.
---

# API test guidelines (course-api)

These rules match the real stack in `course-api/`: Express 4, Node's built-in test runner (`node --test`), `supertest`, and the in-memory store in `db/store.js`. Do not add Jest, Mocha, or other test libraries.

## Setup
- Import the app from `server.js` and call it with `supertest`. `server.js` only listens when run directly, so importing it does not open a port.
- Import the store and call `store.reset()` in `test.beforeEach` so every test starts from the seed data (two users, ids 1 and 2).
- Use `node:assert` (`assert.equal`, `assert.ok`) as `tests/users.test.js` does.
- Put test files in `course-api/tests/` with the `.test.js` suffix.

## Contract
- The source of truth is `course-api/docs/api.md`. Write expectations from it, not from the current implementation.
- Check the status code and the body shape. Errors must be `{ "error": "message" }`.
- Status codes: `200` for reads and updates, `201` for create, `400` for missing or invalid input, `404` for a missing record.
- Cover the documented rules: `POST /users` needs `name` and `email`; `PUT /users/:id` needs at least one of them; both return `404` for an unknown id where documented.

## Structure
- One behavior per test. Name it after the behavior: `PUT /users/:id returns 400 when neither field is given`.
- Arrange with the request itself. Do not share mutable state between tests except through `beforeEach` reset.
- Do not test store internals through the HTTP tests. Test them through the API.

## Rules
- Never change API source (`server.js`, `routes/`, `db/`) to make a test pass. Report the failure instead.
- Never use `test.only`, `describe.only`, or `it.only`. They hide the rest of the suite.
- Never add `.skip` without a reason written in the test name.
- Do not install packages to run tests. If dependencies are missing, report that.

## Running
- From `course-api/`: `node --test tests/<file>.test.js` for targeted runs; `npm test` for the full suite.
- Lint with `npm run lint` when test files change.
