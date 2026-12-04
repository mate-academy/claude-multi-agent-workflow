---
name: api-conventions
description: Conventions for the Express course API (routes, store, validation, error shape, tests). Use when adding or reviewing routes, validation, error responses or tests in this project.
---

# API conventions

- One route file per resource in `routes/`; mount it in `server.js` under its base path.
- All data access goes through `db/store.js`. Routes never hold state.
- Validate input in the route: `400` on bad input, `404` when a record is missing.
- Errors are JSON: `{ "error": "message" }`.
- Ids from the URL are converted with `Number(req.params.id)`; reject non-numeric ids with `400`.
- Every endpoint gets tests in `tests/<resource>.test.js` (node:test + supertest, `store.reset()` in `beforeEach`),
  covering success, `400` and `404` cases.
- Document every endpoint in `api.md`.
- Before finishing: `npm run lint` and `npm test` must pass.
