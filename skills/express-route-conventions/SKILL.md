---
name: express-route-conventions
description: Conventions for Express routes in this project - status codes, error shape and validation. Use when reviewing or writing Express route handlers or their tests.
---

# Express route conventions

- Validate request body, params and query before using them; reject bad input with 400.
- Use these status codes: 200 OK, 201 created, 204 deleted, 400 invalid input, 404 not found.
- Every error response has the shape `{ "error": "<message>" }`.
- Never return stack traces or internal details to the client.
- Every route has at least one success test and one failure test.
