---
name: express-endpoint
description: Checklist for adding or changing an Express API endpoint so it passes code-quality review the first time. Covers routing, input validation, status codes, error shape, data-layer access and the tests to write. Use when asked to add, change or fix a route or endpoint (GET/POST/PUT/PATCH/DELETE) in a Node.js/Express project, before running /code-quality:check.
---

# Adding or changing an Express endpoint

Work through this before you hand the change to `/code-quality:check`. Each item is something `code-reviewer` checks and `test-writer` tests, so getting it right now saves a review round.

**The project's own rules come first.** Read the `CLAUDE.md` nearest the code and the API docs (e.g. `docs/api.md`). Where they disagree with this list, they win. The examples use the course API's names (`routes/users.js`, `db/store.js`); use your project's equivalents.

## 1. Where the code goes
- One router file per resource (`routes/<resource>.js`), mounted once in the entry file under its base path: `app.use('/users', usersRouter)`.
- Every read and write goes through the data layer (e.g. `db/store.js`). A route never keeps state in module variables.
- If the endpoint needs a new data operation, add it to the data layer, and **return copies** (`{ ...user }`, `users.map((u) => ({ ...u }))`), never the stored objects themselves. Otherwise callers can change stored data without going through the data layer.

## 2. Validate input in the route, before touching data
- **Path ids:** parse them and reject anything that isn't a positive integer with `400`. `Number('abc')` is `NaN`, and a `NaN` lookup turns into a misleading `404`.
  ```js
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'id must be a positive integer' });
  ```
- **Required body fields:** must be present, of the right type, and not empty after trimming. `if (!name)` lets `123` and `['x']` through.
- **Updates (PUT/PATCH):** require at least one known field, and validate each field that is present with the same rules as create.
- **Unknown fields:** copy only the fields you expect into the record. Never spread `req.body` into it (mass assignment).

## 3. Status codes and response shape

| Situation | Status | Body |
|---|---|---|
| Read OK | `200` | the record or list |
| Created | `201` | the new record, including its id |
| Updated | `200` | the updated record |
| Deleted | `204` | empty |
| Bad input | `400` | `{ "error": "message" }` |
| Record missing | `404` | `{ "error": "message" }` |

- Validate first, then look up the record: bad input is `400` even when the record doesn't exist.
- Every error response uses the project's error shape. Never send a bare string, an HTML page or a stack trace.
- Write error messages for the API's users, not for its developers.

## 4. Tests to write (or leave to test-writer)
For each endpoint, in `tests/<resource>.test.js`, using the project's runner (e.g. `node:test` and `supertest` against the exported app, with no server started):
- the happy path: status, body shape, and the change visible through a follow-up GET;
- one `400` test per kind of bad input: missing field, empty string, wrong type, non-numeric id;
- a `404` test for a missing record;
- for updates: a partial update leaves the other fields unchanged.

Reset the data before each test (e.g. `test.beforeEach(() => store.reset())`).

## 5. Before you call it done
- [ ] The router is mounted, and the API docs describe the endpoint.
- [ ] Lint passes and the tests pass.
- [ ] Run `/code-quality:check` and fix anything it lists under "Must fix".
