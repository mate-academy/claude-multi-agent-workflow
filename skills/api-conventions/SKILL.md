---
name: api-conventions
description: Conventions for this Express API. Use when adding or changing an endpoint, or when asked which status code, error shape or file layout the API uses.
---
- One router file per resource in `routes/`, mounted in `server.js` under its base path.
- All data access goes through `db/store.js`; routes hold no state.
- Validate input in the route: `400` for bad input, `404` for a missing record.
- A successful create returns `201`.
- Errors are JSON: `{ "error": "message" }`.
- CommonJS (`require`), not ES modules.
- Every new or changed endpoint gets a test in `tests/` and an entry in `docs/api.md`.
