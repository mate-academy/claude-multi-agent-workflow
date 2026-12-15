---
name: api-conventions
description: Conventions for reviewing and testing Express APIs (status codes, validation, error shape, test style). Use when reviewing or writing tests for route handlers.
---

# Express API conventions

- Return correct status codes: 201 on create, 400 on invalid input, 404 on missing resource, 409 on conflicts.
- Validate request bodies and params before touching the database.
- Errors use a consistent JSON shape: `{ "error": "message" }`.
- Tests use `node --test` with `supertest`; one `describe` per route, covering success, validation failure, and not-found.
- Never hardcode secrets or absolute paths.
