---
name: api-endpoint
description: Conventions and checklist for adding or changing an endpoint in an Express API, so it passes review first time. Use when asked to "add an endpoint", "add a DELETE route", "add validation to POST /users", "change what this route returns", or when editing files in routes/ or db/store.js.
---

# Adding or changing an Express API endpoint

Follow this checklist whenever you add a route or change how one behaves. These are the same rules the `api-reviewer` agent checks, so following them up front avoids a round of review fixes.

If the project has its own `CLAUDE.md`, read it first. Its rules win over anything here.

## 1. Put it in the right place

- One router file per resource in `routes/` (for example `routes/users.js`), exporting an Express router.
- A new resource needs a new router mounted in `server.js` under its base path, such as `app.use('/orders', ordersRouter)`.
- Never keep state in the route file. All reads and writes go through `db/store.js`. If the store has no helper for what you need, add one there.

## 2. Validate input and use the right status codes

| Situation | Status | Body |
|---|---|---|
| Read succeeded | `200` | the record or list |
| Created | `201` | the new record |
| Deleted, nothing to return | `204` | empty |
| Missing or invalid input | `400` | `{ "error": "<what is wrong>" }` |
| Record not found | `404` | `{ "error": "<resource> not found" }` |

- Route params are strings. Convert `req.params.id` with `Number()` before comparing it to a stored id, and return `400` if the result is `NaN`.
- Check required fields and their types before touching the store.
- `return` when you send a response, so the handler can't go on to send a second one.

## 3. Don't trust the request body

- Copy only the fields you expect, such as `const { name, email } = req.body`. Never spread `req.body` straight into a stored record.
- Never let the client set `id` or other server-owned fields.
- Don't send internal error messages or stack traces to the client.

## 4. Test it

Add tests in `tests/<resource>.test.js` in the existing style: `node:test`, `node:assert`, `supertest` against `app`, and `store.reset()` in `beforeEach`. Cover at least:

- the success case, checking status and body;
- each `400` case (each missing or invalid field);
- the `404` case for a missing record.

Then run `npm test` and `npm run lint` from the API folder. Both must pass.

## 5. Document it

If the project has API docs (for example `docs/api.md`), add or update the entry: method, path, request body, responses and status codes.
