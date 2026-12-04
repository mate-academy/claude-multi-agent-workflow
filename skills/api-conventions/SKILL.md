---
name: api-conventions
description: Conventions for the course-api Express app: one router per resource, data access only through db/store.js, 400 for bad input, 404 for missing records, and JSON error bodies. Use when adding, changing or reviewing routes in course-api.
---

# course-api conventions

Apply these whenever you touch `course-api/`.

## Layout
- `server.js` is the entry point. It creates the app, mounts routers and listens.
- Each resource gets one router file in `routes/` (for example `routes/users.js`), exporting an `express.Router()`.
- Mount every new router in `server.js` under its base path.

## Data access
- All reads and writes go through `db/store.js`. A route never holds state of its own.
- Convert path ids with `Number(req.params.id)` before calling the store.

## Responses
- Bad input: `400` with `{ "error": "message" }`. Example: `name and email are required`.
- Missing record: `404` with `{ "error": "User not found" }`, using the resource name.
- Create: `201` with the created record. Read and update: `200` with the record.
- Error bodies are always JSON in that one shape.

## Checklist for a new or changed route
1. Validate input in the route before calling the store.
2. Return `404` when a record is missing and `400` for bad input.
3. Add a test for the success path and for each error path in `course-api/tests/`.
4. Run `cd course-api && npm test && npm run lint`.
