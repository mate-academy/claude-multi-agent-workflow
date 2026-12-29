---
name: api-conventions
description: Use when adding or changing an Express endpoint, its validation, error responses, data access or tests. Not for questions that only read or explain code.
---

# API conventions

- One router file per resource in `routes/`, mounted in `server.js`.
- Read and write data only through helpers in `db/store.js`.
- Validate input in the route: `400` for bad input, `404` for a missing record, `201` for a created record.
- Errors are JSON shaped `{ "error": "message" }`.
- Tests use `node:test`, `node:assert` and `supertest`, with `store.reset()` in `test.beforeEach`.
- Keep `docs/api.md` in step with the code.
