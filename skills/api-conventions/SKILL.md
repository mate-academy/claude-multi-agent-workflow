---
name: api-conventions
description: Use when writing or reviewing a route, store change or endpoint in course-api, or when asked what status code, error shape or file layout the API should use.
---

# course-api conventions

Use this checklist whenever you add or change code in `course-api/`.

## Layout
- One router file per resource in `routes/` (`users.js`, `health.js`).
- Mount each router in `server.js` under its base path.
- All data access goes through `db/store.js`. Routes never keep their own state.

## Input and errors
- Validate input inside the route. Return `400` for bad or missing input.
- Return `404` when a record does not exist.
- Every error body is JSON in the shape `{ "error": "message" }`.
- Success codes: `200` for reads and updates, `201` for creates.

## Docs
- Every endpoint must have an entry in `course-api/docs/api.md` with its method, path, body fields and status codes.
- Keep the docs in step with the code. If the code changes, update the docs in the same change.

## Tests
- Add a test in `course-api/tests/` for each new route or status code.
- Run `npm test` and `npm run lint` inside `course-api/` before calling the work done.
