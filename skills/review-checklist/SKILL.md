---
name: review-checklist
description: Checklist for reviewing Express API route code against the course-api conventions - use when reviewing, writing, or fixing routes, store code, or error handling in course-api, or when asked "is this route correct" or "check this against the conventions".
---

# course-api review checklist

Work through every item before declaring code clean. Each item maps to a convention in `course-api/CLAUDE.md`.

## Structure

- [ ] The resource has its own file in `routes/`, exporting an Express router.
- [ ] The router is mounted in `server.js` under its base path.
- [ ] No route holds state directly — all reads and writes go through `db/store.js`.

## Validation

- [ ] Every route validates its input before touching the store (present, right type, sane ranges).
- [ ] Bad input returns `400`; a missing record returns `404`.
- [ ] Validation happens in the route, not inside the store.

## Error shape

- [ ] Every error response is exactly `{ "error": "message" }` — no extra fields, no plain strings, no wrapped objects.

## Quality

- [ ] Edge cases handled: empty body, missing fields, wrong types, unknown ids.
- [ ] No dead code, no duplicated logic that belongs in the store.
- [ ] `npm test` passes for the touched routes.

## How to use

Cite `file:line` for every failed item. An item you cannot verify (e.g. the router is never mounted) counts as failed, not as pass-by-silence.
