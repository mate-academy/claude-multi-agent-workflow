---
name: api-conventions
description: Conventions for this Express API. Use when adding or changing a route, data access, error response or test.
---

# Express API conventions

- One router file per resource in routes/, mounted in server.js under its base path.
- All data access goes through db/store.js. Routes hold no state.
- Validate input in the route. Return 400 for bad input and 404 for a missing record.
- Error bodies are JSON: `{ "error": "message" }`.
- Create returns 201.
- Tests live in tests/, use node:test and supertest, and call `store.reset()` before each test.
- Update docs/api.md when a route changes.
