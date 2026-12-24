---
name: express-api-conventions
description: Conventions for Express API routes, store helpers, validation errors, and test stability in course-api.
---

# Express API Conventions

- Keep one route module per resource under `routes/`.
- Route all data reads and mutations through `db/store.js`.
- Validate required request fields early and return `400` with a clear JSON error message.
- Return `404` when a requested resource ID does not exist instead of throwing.
- Do not alter grading test files unless the task explicitly asks for new tests.
