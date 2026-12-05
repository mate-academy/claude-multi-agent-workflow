---
name: api-conventions
description: Conventions for the Express course API (routes, data store, validation, error shape, tests). Use when reviewing, adding or testing an endpoint in this API.
---
# API conventions

Check code against these rules when reviewing, and follow them when writing tests.

## Structure
- One route file per resource in `routes/`, mounted in `server.js` under its base path.
- All data access goes through helpers in `db/store.js`. Routes never hold state directly.

## Behaviour
- Validate input in the route. Bad input returns `400`; a missing record returns `404`; a successful create returns `201` with the new resource.
- Every error response is JSON in the shape `{ "error": "message" }`.
- Convert `req.params.id` to a number before looking a record up.

## Tests
- Use `node:test` and `node:assert` with `supertest` against the exported `app`. Never call `app.listen()` in a test.
- Call `store.reset()` in `beforeEach` so each test starts from the seed data.
- Every endpoint needs a test for its success status and for each error status it can return.
