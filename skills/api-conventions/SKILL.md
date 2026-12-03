---
name: api-conventions
description: Conventions for Express REST APIs. Use when adding or changing a route, request validation, error responses, or data access in an Express project.
---

# Express API conventions

If the project's CLAUDE.md says otherwise, follow the project.

## Structure
- One route file per resource in `routes/`, exporting an Express router.
- Mount each router in the entry point under its base path.
- All data access goes through the data helper (such as `db/store.js`). Routes never hold state.

## Validation and errors
- Validate input in the route: presence, type, and empty strings.
- Return `400` on bad input and `404` when a record is missing.
- Error responses are JSON: `{ "error": "message" }`.

## Tests
- Every new endpoint gets a test for success and one for each error status it can return.
- Reset shared data before each test.
