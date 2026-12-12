---
name: api-conventions
description: Conventions for the small Express APIs this plugin targets (such as course-api) - project layout, input validation, status codes, error shape, and how tests are written. Use when reviewing, writing or testing route, store or test code in such a project, or when asked "how should this endpoint behave?" or "how do we write tests here?".
---

# Express API conventions

Apply these rules when you review, write, or test code in an Express API like `course-api/`. If the project's own `CLAUDE.md` disagrees with a rule here, the project's `CLAUDE.md` wins.

## Layout

- `server.js` creates the app, mounts routers, and calls `listen` only when run directly (`require.main === module`), so tests can import the app without opening a port.
- `routes/<resource>.js` holds one Express router per resource. It is mounted in `server.js` under the resource's base path (for example `/users`).
- `db/store.js` is the only place that holds data. Routes call its functions and never keep their own state.

## Route rules

- Validate input in the route, before calling the store.
- Required fields must be present **and** have the right type. A non-empty string field must reject `""`, `null`, numbers and objects.
- Ids come from the URL as strings. Convert them with `Number(...)` and treat a result that is not a positive integer as "not found" (`404`) or bad input (`400`) - pick one and use it everywhere.
- Partial updates (`PUT`/`PATCH`) change only the fields that were sent with a valid value.

## Status codes and errors

| Situation | Status |
|-----------|--------|
| Read succeeded | `200` |
| Record created | `201` with the new record in the body |
| Bad or missing input | `400` |
| Record does not exist | `404` |

Every error body is JSON in the shape `{ "error": "<human-readable message>" }`. Never send plain text or an empty body for an error.

## Tests

- Runner: Node's built-in `node:test` with `node:assert`. Run with `npm test`.
- HTTP calls: `supertest` against the exported app - `request(app).get('/users')`.
- Isolation: `test.beforeEach(() => store.reset())` at the top of every test file, so each test starts from the seed data.
- One test per route and response case. Name it `<METHOD> <path> <expected outcome>`, for example `GET /users/:id returns 404 for a missing user`.
- Assert the status first, then the important body fields.
- A test for a known bug that is not fixed yet uses the to-do option, so the suite stays green and the bug stays visible:

```js
test('POST /users rejects a non-string name', { todo: 'bug: name type is not validated' }, async () => {
  const res = await request(app).post('/users').send({ name: 42, email: 'a@example.com' });
  assert.equal(res.status, 400);
});
```

## Lint

- ESLint 9 flat config in `eslint.config.js`. Run with `npm run lint`.
- Unused route arguments are allowed only when named `req`, `res` or `next`.
