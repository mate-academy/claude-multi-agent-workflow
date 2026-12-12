---
name: project-conventions
description: Project conventions for API code. Use when writing, editing or reviewing routes, data access, input validation, error responses or tests.
---

# Project conventions

Read the nearest `CLAUDE.md` first. Where it differs from this list, `CLAUDE.md` wins. Where neither covers something, follow the surrounding code.

## API code
- One route file per resource, mounted under its base path.
- All data access goes through the data layer. Routes hold no state.
- Validate input in the route. Apply the same rules on create and update.
- Return `400` for bad input and `404` for a missing record.
- Error responses are JSON: `{ "error": "message" }`.

## Tests
- Use the existing test framework and file layout.
- Reset shared state before each test.
- Cover the success path and each error path.

## Before finishing
Run the project's test and lint commands, and report any failures.
