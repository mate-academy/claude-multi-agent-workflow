---
name: quality-standards
description: Quality standards for reviewing and testing the Express API in course-api/. Use when reviewing API code, checking input validation or error handling, choosing HTTP status codes, finding test coverage gaps, or writing tests with the Node built-in test runner and supertest. Also use when reporting review findings or test results.
---

# Quality Standards

Shared reference for reviewing and testing the Express API in `course-api/`. It supplies standards and checklists. It does not authorize editing application source: changes to `server.js`, `routes/`, `db/`, `package.json`, or configuration need explicit instruction from the user, outside this skill.

The project's own rules live in `course-api/CLAUDE.md`. Read it and follow it where it is more specific than this skill.

## Code quality standards

- One route file per resource, mounted in `server.js` under its base path.
- All data access goes through `db/store.js`. Routes hold no state.
- Routes validate input and delegate storage. Keep handlers short and single-purpose.
- Return a response on every path (`return res...`) so a handler cannot respond twice.
- Don't hand out internal objects that callers can mutate; prefer copies when it matters.

## Validation and error handling

Check each route for these inputs:

- **Body**: missing, empty, whitespace-only, wrong type (number, array, object instead of string), unexpected extra fields, malformed JSON.
- **Path ids**: non-numeric (`NaN`), zero, negative, fractional, very large.
- **Fields**: format (such as email), length limits, uniqueness where the resource implies it.
- **Failures**: unknown routes and thrown errors should produce a JSON error, not an HTML stack trace.

## Status codes and error shape

| Situation | Status |
|-----------|--------|
| Successful read or update | `200` |
| Successful create | `201` |
| Invalid or missing input | `400` |
| Record not found | `404` |
| Unexpected server error | `500` |

Every error response is JSON shaped `{ "error": "message" }`. Messages say what is wrong and never leak internals or stack traces. Use the same shape on every route.

## Test conventions

- Runner: `node:test` (run with `npm test`). Assertions: `node:assert`. HTTP: `supertest` against `require('../server')`.
- Files: `course-api/tests/<resource>.test.js`, CommonJS.
- Style: flat top-level `test('METHOD /path does something', async () => {...})`; no `describe` nesting; follow the formatting of the existing files.
- Assert on the status code and the relevant body fields, not only that a response came back.

## Coverage and edge cases

For each route, cover the success path, each `400` branch, and each `404` branch. Then add edge cases from the validation checklist above. Also check that a failed request leaves the data unchanged, and that a successful write is visible to a later read.

## Independent and repeatable tests

- Reset state with `test.beforeEach(() => store.reset())`.
- No test relies on the order of other tests or on ids created by them.
- No real ports, network calls, timers, or randomness. `supertest` drives the app directly.

## Preserve existing tests

Never delete, rename, reorder, or weaken existing tests or assertions. Add new tests alongside them. A failing test is information to report, not something to edit away.

## Existing behavior vs. required source changes

Sort every proposed test into one of two groups:

- **Existing behavior**: passes against the current code. These can be written now.
- **Requires a source change**: expects behavior the code does not have yet. Don't write tests that are expected to fail. List them as follow-up recommendations, with the source change each one needs.

Decide by reading the code, not by assuming what it should do.

## Accurate reporting

- Report only what you verified. Cite file paths and line numbers.
- Give test numbers exactly as the runner printed them (total, passed, failed). Never estimate, round, or claim a run that didn't happen.
- If tests were not run, or a tool was unavailable, say so.
- Report failures with their real output. Do not describe a failing result as passing.
- Keep findings (what is wrong) separate from recommendations (what to change).
